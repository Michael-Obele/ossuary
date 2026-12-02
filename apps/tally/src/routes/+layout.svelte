<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { BOOT_LIMIT_MS, DemoBanner, StatusBadge, isNative, removeBootFrame } from '@ossuary/kit';
	import AppNav from '#lib/components/AppNav.svelte';
	import { initOssuary, ossuary } from '#lib/ossuary.js';
	import { announcer } from '#lib/announce.svelte.js';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { registerNativeSaver } from '#lib/native-save.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let failed = $state(false);
	const demo = $derived(demoMode.on || demoState.on);
	const waiting = $derived(ossuary.status === 'loading' || demoMode.preparing);

	// The still first frame from app.html goes once the app can draw its own screen.
	$effect(() => {
		if (!waiting || failed) removeBootFrame();
	});

	onMount(() => {
		demoMode.init();
		demoState.init();
		initOssuary()
			.then(() => demoMode.prepare())
			.catch(() => (failed = true));
		// A frame that never goes would hide the real problem, so it leaves after a while.
		const limit = setTimeout(removeBootFrame, BOOT_LIMIT_MS);
		// Keeps the app working offline. The worker updates itself on the next visit.
		// Absolute URL and root scope: the bundled registration uses "./sw.js", which
		// resolves to /customers/sw.js on a deep link and gets the HTML fallback.
		// A native shell has its own bundled assets, so it never registers a worker.
		if (isNative()) registerNativeSaver();
		else if (!import.meta.env.DEV && 'serviceWorker' in navigator)
			navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
		return () => clearTimeout(limit);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Tally</title>
</svelte:head>

<AppNav />

<div class="min-h-dvh pb-20 md:pb-0 md:pl-44">
	<header class="flex flex-col gap-2 p-3 md:hidden">
		<DemoBanner {demo} />
		{#if !demoMode.on}<StatusBadge {ossuary} />{/if}
	</header>
	<div class="hidden p-3 md:block">
		<DemoBanner {demo} />
	</div>

	{#if failed}
		<main class="mx-auto max-w-3xl p-3">
			<p role="alert" class="rounded-md border border-border p-3">
				The app could not open its storage on this device. Nothing was changed. Close other tabs of
				this app and reload.
			</p>
		</main>
	{:else if waiting}
		<main class="mx-auto max-w-3xl p-3">
			<p class="text-muted-foreground" aria-live="polite">Loading…</p>
		</main>
	{:else}
		<main class="mx-auto w-full max-w-3xl p-3">
			<div role="status" aria-live="polite">
				{#if announcer.text}
					<p class="mb-3 rounded-md border border-border bg-muted p-3">{announcer.text}</p>
				{/if}
			</div>
			{@render children()}
		</main>
	{/if}
</div>

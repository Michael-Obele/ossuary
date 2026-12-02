<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { BOOT_LIMIT_MS, DemoBanner, StatusBadge, isNative, removeBootFrame } from '@ossuary/kit';
	import AppNav from '#lib/components/AppNav.svelte';
	import PatientList from '#lib/components/PatientList.svelte';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { patients } from '#lib/data.js';
	import { initOssuary, ossuary } from '#lib/ossuary.js';
	import { registerNativeSaver } from '#lib/native-save.js';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let failed = $state(false);
	// On in demo mode, or while a circle holds no real patient. Not before there is a circle.
	const demo = $derived(
		demoMode.on ||
			demoState.on ||
			(ossuary.status === 'ready' &&
				patients.current.every((r) => demoState.patientKeys.has(r.key)))
	);
	const waiting = $derived(ossuary.status === 'loading' || demoMode.preparing);
	const ready = $derived(ossuary.status === 'ready');

	// The still first frame from app.html goes once the app can draw its own screen.
	$effect(() => {
		if (!waiting || failed) removeBootFrame();
	});
	// Phones show the list alone on "/" and the detail alone elsewhere. Wide screens show both.
	const isList = $derived(page.route.id === '/');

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
		// resolves to /patients/sw.js on a deep link and gets the HTML fallback.
		// A native shell has its own bundled assets, so it never registers a worker.
		if (isNative()) registerNativeSaver();
		else if (!import.meta.env.DEV && 'serviceWorker' in navigator)
			navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
		return () => clearTimeout(limit);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Visits</title>
</svelte:head>

<AppNav />

<div class="min-h-dvh pb-20 md:pb-0 md:pl-44">
	<header class="flex flex-col gap-2 p-3 md:hidden">
		<DemoBanner {demo} note="Not for real patients." />
		{#if !demoMode.on}<StatusBadge {ossuary} />{/if}
	</header>
	<div class="hidden p-3 md:block">
		<DemoBanner {demo} note="Not for real patients." />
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
		<!-- One tree for both states, so a screen keeps its place when the circle starts. -->
		<div class={cn(ready && 'md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-4 md:px-3')}>
			{#if ready}
				<aside
					aria-label="Patients"
					class={cn(
						'p-3 md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r md:border-border md:pr-4',
						!isList && 'hidden md:block'
					)}
				>
					<PatientList />
				</aside>
			{/if}
			<main class={cn('mx-auto w-full max-w-3xl p-3', ready && isList && 'hidden md:block')}>
				{@render children()}
			</main>
		</div>
	{/if}
</div>

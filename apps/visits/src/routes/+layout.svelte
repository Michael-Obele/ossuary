<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DemoBanner, StatusBadge, isNative } from '@ossuary/kit';
	import AppNav from '#lib/components/AppNav.svelte';
	import PatientList from '#lib/components/PatientList.svelte';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { patients } from '#lib/data.js';
	import { initOssuary, ossuary } from '#lib/ossuary.js';
	import { registerNativeSaver } from '#lib/native-save.js';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let failed = $state(false);
	// On while demo mode is on, or while the device holds no real patient.
	const demo = $derived(
		demoState.on || patients.current.every((r) => demoState.patientKeys.has(r.key))
	);
	// Phones show the list alone on "/" and the detail alone elsewhere. Wide screens show both.
	const isList = $derived(page.route.id === '/');

	onMount(() => {
		demoState.init();
		initOssuary().catch(() => (failed = true));
		// Keeps the app working offline. The worker updates itself on the next visit.
		// Absolute URL and root scope: the bundled registration uses "./sw.js", which
		// resolves to /patients/sw.js on a deep link and gets the HTML fallback.
		// A native shell has its own bundled assets, so it never registers a worker.
		if (isNative()) registerNativeSaver();
		else if (!import.meta.env.DEV && 'serviceWorker' in navigator)
			navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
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
		<StatusBadge {ossuary} />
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
	{:else if ossuary.status === 'loading'}
		<main class="mx-auto max-w-3xl p-3">
			<p class="text-muted-foreground" aria-live="polite">Loading…</p>
		</main>
	{:else}
		<div class="md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-4 md:px-3">
			<aside
				aria-label="Patients"
				class={cn(
					'p-3 md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r md:border-border md:pr-4',
					!isList && 'hidden md:block'
				)}
			>
				<PatientList />
			</aside>
			<main class={cn('mx-auto w-full max-w-3xl p-3', isList && 'hidden md:block')}>
				{@render children()}
			</main>
		</div>
	{/if}
</div>

<script lang="ts">
	import { onMount } from 'svelte';
	import { NetworkWeather, type DemoRecord } from '@ossuary/kit';
	import { collections } from '#lib/collections.js';
	import { generateTallyDemo } from '#lib/demo.js';

	const REPO = 'https://github.com/Michael-Obele/ossuary';

	// The kit asks for a synchronous demo, but the app's generator returns a Promise.
	// So one batch is loaded on mount, then one record is handed out per call.
	let pool = $state<DemoRecord[]>([]);
	let loadFailed = $state(false);

	onMount(() => {
		generateTallyDemo(1, new Date())
			.then((d) => {
				pool = [
					...d.customers.map((c) => ({ c: 'customer', k: c.key, fields: { ...c.fields } })),
					...d.entries.map((e) => ({ c: 'entry', k: e.key, fields: { ...e.fields } }))
				];
			})
			.catch(() => (loadFailed = true));
	});

	// shortcut: one batch of 102 demo records, reused after 102 adds, upgrade: a seeded generator call per add
	const demo = (seed: number): DemoRecord[] => (pool.length ? [pool[seed % pool.length]] : []);
</script>

<section class="lab rounded-md p-4 font-mono" aria-labelledby="lab-title">
	<h1 id="lab-title" class="text-xl font-semibold">Lab</h1>
	<p class="mt-2 text-sm">
		Two devices share ledger entries over a bad network. Drop packets, cut the link, then run.
	</p>
	<p class="mt-2 text-sm">
		<a class="underline underline-offset-4" href={REPO}>Source code on GitHub</a>
	</p>

	<div class="mt-4">
		{#if loadFailed}
			<p role="alert" class="rounded-md border border-border p-3 text-sm">
				The demo records could not be made. Reload the page.
			</p>
		{:else if pool.length === 0}
			<p class="text-sm text-muted-foreground" aria-live="polite">Making demo records…</p>
		{:else}
			<NetworkWeather {collections} {demo} />
		{/if}
	</div>
</section>

<style>
	/* Near-black tokens for this page only. The kit reads the same token names as the rest of the app. */
	.lab {
		--background: oklch(0.13 0 0);
		--foreground: oklch(0.93 0.01 90);
		--card: oklch(0.17 0 0);
		--card-foreground: oklch(0.93 0.01 90);
		--popover: oklch(0.17 0 0);
		--popover-foreground: oklch(0.93 0.01 90);
		--primary: oklch(0.92 0.02 90);
		--primary-foreground: oklch(0.13 0 0);
		--secondary: oklch(0.22 0 0);
		--secondary-foreground: oklch(0.93 0.01 90);
		--muted: oklch(0.22 0 0);
		--muted-foreground: oklch(0.72 0 0);
		--accent: oklch(0.22 0 0);
		--accent-foreground: oklch(0.93 0.01 90);
		--destructive: oklch(0.72 0.17 25);
		--border: oklch(0.32 0 0);
		--input: oklch(0.5 0 0);
		--ring: oklch(0.92 0.02 90);
		background-color: var(--background);
		color: var(--foreground);
	}
</style>

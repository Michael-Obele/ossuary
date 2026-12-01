<script lang="ts">
	import { onMount } from 'svelte';
	import { customers, entries } from '#lib/data.js';
	import { ossuary } from '#lib/ossuary.js';

	// Set in vite.config.ts at build time.
	const build = __BUILD_ID__;
	const THREAT_MODEL = 'https://github.com/Michael-Obele/ossuary/blob/main/docs/threat-model.md';

	let persisted = $state<'checking' | 'yes' | 'no' | 'unknown'>('checking');
	let incomplete = $state<number | null>(null);

	onMount(async () => {
		try {
			const s = navigator.storage;
			persisted = (await s.persisted()) || (await s.persist()) ? 'yes' : 'no';
		} catch {
			persisted = 'unknown';
		}
	});

	// Records that lack a field, for example a change that has not arrived yet.
	$effect(() => {
		const shown = customers.current.length + entries.current.length;
		if (ossuary.status !== 'ready') return;
		void (async () => {
			const all = await Promise.all([
				ossuary.replica.records('customer'),
				ossuary.replica.records('entry')
			]);
			incomplete = all[0].length + all[1].length - shown;
		})().catch(() => (incomplete = null));
	});

	const persistText = $derived(
		{
			checking: 'Checking.',
			yes: 'Yes. The browser keeps your data unless you clear it.',
			no: 'No. The browser may remove the data when the phone runs low on space.',
			unknown: 'This browser did not say.'
		}[persisted]
	);
</script>

<h1 class="text-2xl font-semibold">About Tally</h1>

<p class="mt-2">
	Tally is a skeleton demo. Do not use it for real money records. It keeps no account and sends
	nothing to a server.
</p>

<section class="mt-6" aria-labelledby="priv-h">
	<h2 id="priv-h" class="text-lg font-semibold">Your data</h2>
	<ul class="mt-2 list-disc space-y-1 pl-5">
		<li>Stored on this device: your customers and entries, in this browser.</li>
		<li>Encrypted: the packets you send to another device, so a stranger cannot read them.</li>
		<li>
			Not encrypted: the data kept on the phone itself. Anyone who opens the phone can read it.
		</li>
		<li>Nothing leaves this device except what you choose to send.</li>
		<li>iPhone and iPad are not supported.</li>
	</ul>
	<p class="mt-3">
		<a
			class="underline underline-offset-2"
			href={THREAT_MODEL}
			target="_blank"
			rel="noopener noreferrer"
		>
			Read the threat model (opens a new tab)
		</a>
	</p>
</section>

<section class="mt-6" aria-labelledby="facts-h">
	<h2 id="facts-h" class="text-lg font-semibold">This copy</h2>
	<dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
		<dt class="font-medium">Licence</dt>
		<dd>MIT</dd>
		<dt class="font-medium">Build</dt>
		<dd>{build}</dd>
		<dt class="font-medium">Kept by the browser</dt>
		<dd aria-live="polite">{persistText}</dd>
		<dt class="font-medium">Incomplete records</dt>
		<dd aria-live="polite">
			{incomplete ?? 'Not counted yet'}
			{#if incomplete}(waiting for more changes){/if}
		</dd>
	</dl>
</section>

<p class="mt-6 text-sm text-muted-foreground">Works offline. Built on Ossuary.</p>

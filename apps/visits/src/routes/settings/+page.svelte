<script lang="ts">
	import DemoControls from '#lib/components/DemoControls.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { readSms, saveSms } from '#lib/local-settings.js';
	import { ossuary } from '#lib/ossuary.js';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';

	let sms = $state('');
	let saved = $state<'' | 'ok' | 'fail'>('');
	// Digits, spaces, plus, dashes and brackets only, at most 20 characters.
	const smsBad = $derived(sms.trim() !== '' && !/^[+\d][\d\s()-]{3,19}$/.test(sms.trim()));

	onMount(() => (sms = readSms()));

	function save(e: SubmitEvent) {
		e.preventDefault();
		if (smsBad) return;
		saved = saveSms(sms) ? 'ok' : 'fail';
	}
</script>

<h1 class="text-2xl font-semibold">Settings</h1>

<p class="mt-2 text-sm text-muted-foreground">
	Visits is a skeleton demo and not a medical device. Do not use it for real patients.
</p>

<section class="mt-6" aria-labelledby="dev-h">
	<h2 id="dev-h" class="text-lg font-semibold">This device</h2>
	<p class="mt-1 text-sm">
		Device name: <strong>{ossuary.deviceName || 'not set'}</strong>. You choose it when you make or
		join a circle.
	</p>
	<form class="mt-3 flex max-w-sm flex-col gap-2" onsubmit={save}>
		<Label for="sms">Phone number for text messages</Label>
		<Input
			id="sms"
			type="tel"
			inputmode="tel"
			autocomplete="off"
			bind:value={sms}
			aria-invalid={smsBad}
			aria-describedby="sms-help"
			class="min-h-11"
		/>
		<p id="sms-help" class="text-sm {smsBad ? 'text-destructive' : 'text-muted-foreground'}">
			{smsBad
				? 'Use digits, spaces, plus, dashes or brackets only.'
				: 'Optional. The number you send sync texts to. It stays on this device.'}
		</p>
		<Button type="submit" class="min-h-11 self-start" disabled={smsBad}>Save number</Button>
		<p role="status" class="text-sm">
			{#if saved === 'ok'}Saved.{:else if saved === 'fail'}Could not save. This browser blocks
				storage. Nothing was changed.{/if}
		</p>
	</form>
</section>

<section class="mt-6" aria-labelledby="demo-h">
	<h2 id="demo-h" class="text-lg font-semibold">Demo data</h2>
	<p class="mt-1 text-sm text-muted-foreground">
		Fills the app with made up patients and visits. Visits is a skeleton demo and not a medical
		device. Removing demo data deletes only what it added.
	</p>
	<div class="mt-3">
		{#if ossuary.status === 'no-circle'}
			<NoCircle />
		{:else if ossuary.status === 'ready'}
			<DemoControls />
			{#if demoState.on}
				<p class="mt-2 text-sm text-muted-foreground">
					{demoState.count} demo records on this device.
				</p>
			{/if}
		{/if}
	</div>
</section>

<section class="mt-6" aria-labelledby="install-h">
	<h2 id="install-h" class="text-lg font-semibold">Install on your phone</h2>
	<p class="mt-1 text-sm text-muted-foreground">
		Open this page in Chrome on Android. Open the menu and choose Install app or Add to Home screen.
		After that it opens without a network. iPhone and iPad are not supported.
	</p>
</section>

<p class="mt-6 text-sm">
	<a class="underline underline-offset-2" href={resolve('/about')}>About this app</a>
</p>

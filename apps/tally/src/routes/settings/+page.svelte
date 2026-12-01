<script lang="ts">
	import DemoControls from '#lib/components/DemoControls.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { circles, currencyOf } from '#lib/data.js';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { checkDeviceName } from '#lib/device-name.js';
	import { CURRENCIES, type Currency } from '#lib/collections.js';
	import { setCurrency } from '#lib/circle-settings.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { readSms, saveSms } from '#lib/local-settings.js';
	import { ossuary } from '#lib/ossuary.js';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';

	let saved = $state<'' | 'ok' | 'fail'>('');
	const currency = $derived(currencyOf(circles.current));

	async function change(e: Event) {
		const code = (e.currentTarget as HTMLSelectElement).value as Currency;
		saved = '';
		try {
			await setCurrency(code);
			saved = 'ok';
		} catch {
			saved = 'fail';
		}
	}

	let deviceInput = $state('');
	let deviceSaved = $state<'' | 'ok' | 'fail'>('');
	let deviceError = $state('');

	async function saveDevice(e: SubmitEvent) {
		e.preventDefault();
		deviceSaved = '';
		const checked = checkDeviceName(deviceInput);
		if (!checked.ok) {
			deviceError = checked.error;
			return;
		}
		deviceError = '';
		try {
			const r = await ossuary.renameDevice(checked.name);
			if (r.ok) {
				deviceInput = checked.name;
				deviceSaved = 'ok';
			} else {
				deviceSaved = 'fail';
			}
		} catch {
			deviceSaved = 'fail';
		}
	}

	let sms = $state('');
	let smsSaved = $state<'' | 'ok' | 'fail'>('');
	// Digits, spaces, plus, dashes and brackets only, at most 20 characters.
	const smsBad = $derived(sms.trim() !== '' && !/^[+\d][\d\s()-]{3,19}$/.test(sms.trim()));

	onMount(() => {
		deviceInput = ossuary.deviceName;
		sms = readSms();
	});

	function saveNumber(e: SubmitEvent) {
		e.preventDefault();
		if (smsBad) return;
		smsSaved = saveSms(sms) ? 'ok' : 'fail';
	}
</script>

<h1 class="text-2xl font-semibold">Settings</h1>

<p class="mt-2 text-sm text-muted-foreground">
	Tally is a skeleton demo. Do not use it for real money records.
</p>

<section class="mt-6" aria-labelledby="dev-h">
	<h2 id="dev-h" class="text-lg font-semibold">This device</h2>
	{#if ossuary.status === 'ready'}
		<form class="mt-3 flex max-w-sm flex-col gap-2" onsubmit={saveDevice}>
			<Label for="device-name">Device name</Label>
			<Input
				id="device-name"
				type="text"
				autocomplete="off"
				bind:value={deviceInput}
				aria-invalid={deviceError !== ''}
				aria-describedby="device-help"
				class="min-h-11"
			/>
			<p
				id="device-help"
				class="text-sm {deviceError ? 'text-destructive' : 'text-muted-foreground'}"
			>
				{deviceError || 'The other phones in the circle see this name.'}
			</p>
			<Button type="submit" class="min-h-11 self-start">Save name</Button>
			<p role="status" class="text-sm">
				{#if deviceSaved === 'ok'}Saved.{:else if deviceSaved === 'fail'}Could not save the name.
					Nothing was changed.{/if}
			</p>
		</form>
	{/if}
	<form class="mt-6 flex max-w-sm flex-col gap-2" onsubmit={saveNumber}>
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
			{#if smsSaved === 'ok'}Saved.{:else if smsSaved === 'fail'}Could not save. This browser blocks
				storage. Nothing was changed.{/if}
		</p>
	</form>
</section>

<section class="mt-6" aria-labelledby="cur-h">
	<h2 id="cur-h" class="text-lg font-semibold">Currency</h2>
	<p class="mt-1 text-sm text-muted-foreground">
		Every device in the circle shows amounts in this currency.
	</p>
	{#if ossuary.status === 'no-circle'}
		<div class="mt-3"><NoCircle /></div>
	{:else if ossuary.status === 'ready'}
		<div class="mt-3 flex max-w-sm flex-col gap-2">
			<Label for="currency">Currency</Label>
			<select
				id="currency"
				class="min-h-11 rounded-md border border-input bg-background px-3 text-foreground"
				value={currency}
				onchange={change}
			>
				{#each CURRENCIES as code (code)}
					<option value={code}>{code}</option>
				{/each}
			</select>
			<p role="status" class="text-sm">
				{#if saved === 'ok'}Saved.{:else if saved === 'fail'}Could not save. Nothing was changed.{/if}
			</p>
		</div>
	{/if}
</section>

<section class="mt-6" aria-labelledby="demo-h">
	<h2 id="demo-h" class="text-lg font-semibold">Demo data</h2>
	<p class="mt-1 text-sm text-muted-foreground">
		Fills the app with made up customers and entries. Removing demo data deletes only what it added.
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

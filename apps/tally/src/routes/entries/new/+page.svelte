<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { announce } from '#lib/announce.svelte.js';
	import { currencyOf, customers, entries, circles, loadAll } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { saveEntry } from '#lib/entry-actions.js';
	import { isOverpayment, savedMessage, type EntryDraft } from '#lib/entry-form.js';
	import { ossuary } from '#lib/ossuary.js';
	import { ENTRY_TYPES } from '#lib/collections.js';
	import { owed, type Entry } from '#lib/ledger.js';
	import { formatMoney, toKobo } from '#lib/money.js';
	import { toCustomer, toEntry } from '#lib/records.js';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	let saveError = $state('');
	let saving = $state(false);
	let pending = $state<{ draft: EntryDraft; kobo: number; owedKobo: number; name: string } | null>(
		null
	);

	const customerList = $derived(customers.current.map(toCustomer));
	const entryList = $derived<Entry[]>(entries.current.map(toEntry));
	const currency = $derived(currencyOf(circles.current));

	// Where to go after saving: the screen the user came from. Only in-app paths are allowed.
	const back = $derived.by(() => {
		const p = page.url.searchParams.get('from') ?? '';
		return p.startsWith('/') && !p.startsWith('//') ? p : '/';
	});
	const presetCustomer = $derived(page.url.searchParams.get('customer') ?? '');
	const presetType = $derived(
		ENTRY_TYPES.find((t) => t === page.url.searchParams.get('type')) ?? 'sale_cash'
	);
	const presetMissing = $derived(
		presetCustomer !== '' && !customerList.some((c) => c.key === presetCustomer)
	);

	async function commit(draft: EntryDraft, kobo: number) {
		saving = true;
		saveError = '';
		try {
			await saveEntry(draft, new Date().toISOString());
		} catch {
			// The form keeps what was typed.
			saveError = 'Could not save. Nothing was changed. Try again.';
			return;
		} finally {
			saving = false;
		}
		announce(savedMessage(draft.type, kobo, currency));
		// shortcut: `back` is checked above to be an in-app path; typed resolve() needs the routes of tasks 3.1 and 3.2.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(back);
	}

	function onsave(draft: EntryDraft) {
		saveError = '';
		const kobo = toKobo(draft.amount);
		const name = customerList.find((c) => c.key === draft.customerId)?.name ?? '';
		if (kobo === null) return;
		if (draft.customerId && !customerList.some((c) => c.key === draft.customerId)) {
			saveError = 'This customer is not on this device.';
			return;
		}
		const owedKobo = owed(draft.customerId, entryList);
		if (isOverpayment(draft.type, kobo, owedKobo)) {
			pending = { draft, kobo, owedKobo, name };
			return;
		}
		void commit(draft, kobo);
	}
</script>

<h1 class="text-2xl font-semibold">New entry</h1>
<div class="mt-4">
	{#if ossuary.status === 'no-circle'}
		<NoCircle />
	{:else if load.failed}
		<p role="alert" class="rounded-md border border-border p-3">
			Could not read your records. Nothing was changed. Reload the page and try again.
		</p>
	{:else if !load.loaded}
		{#if load.slow}<ListSkeleton />{/if}
	{:else}
		{#if presetMissing}
			<p role="alert" class="mb-4 rounded-md border border-border p-3">
				This customer is not on this device.
			</p>
		{/if}
		<EntryForm
			customers={customerList}
			{currency}
			presetCustomer={presetMissing ? '' : presetCustomer}
			{presetType}
			{saveError}
			{saving}
			{onsave}
		/>
	{/if}
</div>

<Dialog.Root
	open={pending !== null}
	onOpenChange={(open) => {
		if (!open) pending = null;
	}}
>
	{#if pending}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>This is more than {pending.name || 'the customer'} owes</Dialog.Title>
				<Dialog.Description>
					{pending.name || 'The customer'} owes {formatMoney(
						Math.max(pending.owedKobo, 0),
						currency
					)}. This payment is {formatMoney(pending.kobo, currency)}. Save it anyway?
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="outline" class="min-h-11" onclick={() => (pending = null)}>
					Change amount
				</Button>
				<Button
					class="min-h-11"
					onclick={() => {
						const p = pending;
						pending = null;
						if (p) void commit(p.draft, p.kobo);
					}}
				>
					Save payment anyway
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	{/if}
</Dialog.Root>

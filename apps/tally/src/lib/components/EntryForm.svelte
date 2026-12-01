<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { untrack } from 'svelte';
	import AmountInput from './AmountInput.svelte';
	import CustomerPicker from './CustomerPicker.svelte';
	import TypeTabs from './TypeTabs.svelte';
	import { needsCustomer } from '#lib/ledger.js';
	import type { EntryType } from '#lib/collections.js';
	import { validateEntry, type EntryDraft, type EntryErrors } from '#lib/entry-form.js';
	import type { Customer } from '#lib/records.js';

	interface Props {
		customers: Customer[];
		currency: string;
		/** Customer chosen before the form opened (from a Receive payment button). */
		presetCustomer?: string;
		/** Type chosen before the form opened (from a Receive payment button). */
		presetType?: EntryType;
		/** Shown under the form when a save fails. The form keeps what was typed. */
		saveError?: string;
		saving?: boolean;
		onsave: (draft: EntryDraft) => void;
	}
	let {
		customers,
		currency,
		presetCustomer = '',
		presetType = 'sale_cash',
		saveError = '',
		saving = false,
		onsave
	}: Props = $props();

	let type = $state<EntryType>(untrack(() => presetType));
	let amount = $state('');
	// The preset applies when the form opens. Later changes to the URL do not overwrite what was typed.
	let customerId = $state(untrack(() => presetCustomer));
	let item = $state('');
	let errors = $state<EntryErrors>({});

	const customerNeeded = $derived(needsCustomer(type));

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const draft: EntryDraft = { type, amount, customerId, item };
		errors = validateEntry(draft);
		if (Object.keys(errors).length > 0) return;
		onsave(draft);
	}
</script>

<form onsubmit={submit} novalidate class="flex flex-col gap-5">
	<fieldset class="flex flex-col gap-1.5">
		<legend class="mb-1.5 text-base font-medium">What happened</legend>
		<TypeTabs bind:value={type} />
	</fieldset>

	<AmountInput bind:value={amount} {currency} error={errors.amount} />

	{#if customerNeeded}
		<CustomerPicker {customers} bind:selected={customerId} error={errors.customer} />
	{/if}

	<div class="flex flex-col gap-1.5">
		<Label for="item" class="text-base">Item (optional)</Label>
		<Input
			id="item"
			class="h-14 text-base"
			autocomplete="off"
			bind:value={item}
			aria-invalid={errors.item ? true : undefined}
			aria-describedby={errors.item ? 'item-err' : undefined}
		/>
		{#if errors.item}<p id="item-err" class="text-sm text-destructive">{errors.item}</p>{/if}
	</div>

	{#if saveError}
		<p role="alert" class="rounded-md border border-border p-3">{saveError}</p>
	{/if}

	<Button type="submit" size="lg" class="min-h-14 text-lg" disabled={saving}>
		{saving ? 'Saving…' : 'Save entry'}
	</Button>
</form>

<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { voidEntry } from '#lib/entry-actions.js';
	import { TYPE_LABELS } from '#lib/entry-form.js';
	import { formatMoney } from '#lib/money.js';
	import { cn } from '#lib/utils.js';
	import type { Entry } from '#lib/ledger.js';

	interface Props {
		entry: Entry;
		/** Customer name, when the entry names one. */
		customerName?: string;
		currency: string;
	}
	let { entry, customerName, currency }: Props = $props();

	let confirmOpen = $state(false);
	let voiding = $state(false);
	let voidError = $state('');

	const when = $derived(
		new Date(entry.at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
	);

	async function doVoid() {
		voiding = true;
		voidError = '';
		try {
			await voidEntry(entry.key);
			confirmOpen = false;
		} catch {
			voidError = 'Could not void this entry. Nothing was changed. Try again.';
		} finally {
			voiding = false;
		}
	}
</script>

<!-- A voided entry stays on screen, greyed out, so the books show what was removed. -->
<div
	class={cn(
		'flex min-h-14 items-center justify-between gap-3 rounded-md border border-border p-3',
		entry.voided && 'text-muted-foreground opacity-60'
	)}
>
	<div class="flex min-w-0 flex-col">
		<span class="font-medium">
			{TYPE_LABELS[entry.type]}{customerName ? `, ${customerName}` : ''}
		</span>
		<span class="text-sm text-muted-foreground">{when}{entry.item ? `, ${entry.item}` : ''}</span>
	</div>
	<div class="flex shrink-0 items-center gap-2">
		<span class={cn('text-lg tabular-nums', entry.voided && 'line-through')}>
			{formatMoney(entry.amountKobo, currency)}
		</span>
		{#if entry.voided}
			<Badge variant="secondary">Voided</Badge>
		{:else}
			<Button variant="ghost" class="min-h-11" onclick={() => (confirmOpen = true)}>
				Void entry
			</Button>
		{/if}
	</div>
</div>

<Dialog.Root bind:open={confirmOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Void this entry?</Dialog.Title>
			<Dialog.Description>
				It stops counting in totals and balances. The entry stays here, greyed out and marked
				Voided.
			</Dialog.Description>
		</Dialog.Header>
		{#if voidError}<p role="alert" class="text-sm text-destructive">{voidError}</p>{/if}
		<Dialog.Footer>
			<Button variant="outline" class="min-h-11" onclick={() => (confirmOpen = false)}>
				Keep entry
			</Button>
			<Button variant="destructive" class="min-h-11" disabled={voiding} onclick={doVoid}>
				{voiding ? 'Voiding…' : 'Void entry'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

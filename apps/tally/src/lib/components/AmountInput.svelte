<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { formatMoney, toKobo } from '#lib/money.js';

	interface Props {
		/** Text as typed. Only `toKobo` turns it into a number for storage. */
		value?: string;
		currency: string;
		error?: string;
	}
	let { value = $bindable(''), currency, error }: Props = $props();

	const kobo = $derived(toKobo(value));
	const preview = $derived(kobo === null ? '' : formatMoney(kobo, currency));
</script>

<div class="flex flex-col gap-1.5">
	<Label for="amount" class="text-base">Amount</Label>
	<Input
		id="amount"
		inputmode="decimal"
		autocomplete="off"
		placeholder="0.00"
		class="h-16 text-3xl"
		bind:value
		aria-invalid={error ? true : undefined}
		aria-describedby={error ? 'amount-preview amount-err' : 'amount-preview'}
	/>
	<p id="amount-preview" aria-live="polite" class="text-lg text-muted-foreground">{preview}</p>
	{#if error}<p id="amount-err" class="text-sm text-destructive">{error}</p>{/if}
</div>

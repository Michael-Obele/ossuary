<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatMoney } from '#lib/money.js';
	import type { Totals } from '#lib/ledger.js';

	let { totals, currency }: { totals: Totals; currency: string } = $props();

	const rows = $derived([
		{ label: 'Cash in', value: totals.cashIn },
		{ label: 'Credit given', value: totals.creditGiven },
		{ label: 'Expenses', value: totals.expenses }
	]);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Today</Card.Title>
	</Card.Header>
	<Card.Content>
		<dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			{#each rows as row (row.label)}
				<div class="flex flex-col">
					<dt class="text-sm text-muted-foreground">{row.label}</dt>
					<dd class="text-lg tabular-nums">{formatMoney(row.value, currency)}</dd>
				</div>
			{/each}
		</dl>
		<p class="mt-4 border-t border-border pt-3">
			<span class="text-sm text-muted-foreground">Net</span>
			<span class="ml-2 text-2xl font-semibold tabular-nums">
				{formatMoney(totals.net, currency)}
			</span>
		</p>
	</Card.Content>
</Card.Root>

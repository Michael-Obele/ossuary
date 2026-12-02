<script lang="ts">
	// Shown inside the sync card: the totals this device now holds, so two phones can be read
	// side by side. No count-up and no colour change: these are money figures.
	import { circles, currencyOf, entries } from '#lib/data.js';
	import { localDay, todayTotals } from '#lib/ledger.js';
	import { formatMoney } from '#lib/money.js';
	import { toEntry } from '#lib/records.js';

	const currency = $derived(currencyOf(circles.current));
	const totals = $derived.by(() => {
		const day = localDay(new Date());
		return todayTotals(entries.current.map(toEntry), day.start, day.end);
	});
	const rows = $derived([
		{ label: 'Cash in', value: totals.cashIn },
		{ label: 'Credit given', value: totals.creditGiven },
		{ label: 'Expenses', value: totals.expenses },
		{ label: 'Net', value: totals.net }
	]);
</script>

<section aria-label="Totals for today on this device" class="space-y-2 border-t border-border pt-3">
	<h3 class="text-sm font-medium text-muted-foreground">Today, on this device</h3>
	<dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		{#each rows as row (row.label)}
			<div>
				<dt class="text-xs text-muted-foreground">{row.label}</dt>
				<dd class="font-medium tabular-nums">{formatMoney(row.value, currency)}</dd>
			</div>
		{/each}
	</dl>
</section>

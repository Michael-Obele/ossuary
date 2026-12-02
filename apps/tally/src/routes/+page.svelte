<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import Empty from '#lib/components/Empty.svelte';
	import EntryRow from '#lib/components/EntryRow.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import Welcome from '#lib/components/Welcome.svelte';
	import TotalsCard from '#lib/components/TotalsCard.svelte';
	import { currencyOf, customers, entries, circles, loadAll } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { localDay, todayTotals, type Entry } from '#lib/ledger.js';
	import { ossuary } from '#lib/ossuary.js';
	import { toCustomer, toEntry } from '#lib/records.js';
	import { hasNoRecords, newestFirst } from '#lib/views.js';
	import DemoControls from '#lib/components/DemoControls.svelte';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	const currency = $derived(currencyOf(circles.current));
	const names = $derived(new Map(customers.current.map((r) => [r.key, toCustomer(r).name])));

	// Computed once per render. The day boundary follows the device's local time zone.
	const day = $derived(localDay(new Date()));
	const todays = $derived<Entry[]>(
		newestFirst(
			entries.current.map(toEntry).filter((e) => {
				const t = Date.parse(e.at);
				return t >= day.start && t < day.end;
			})
		)
	);
	const totals = $derived(todayTotals(todays, day.start, day.end));
	// No customers and no entries at all: offer demo data, same as Settings.
	const noRecords = $derived(hasNoRecords(customers.current.length, entries.current.length));
</script>

{#if ossuary.status === 'no-circle'}
	<Welcome />
{:else if load.failed}
	<h1 class="sr-only">Today</h1>
	<p role="alert" class="rounded-md border border-border p-3">
		Could not read today's entries. Nothing was changed. Reload the page and try again.
	</p>
{:else if !load.loaded}
	<h1 class="sr-only">Today</h1>
	{#if load.slow}<ListSkeleton />{/if}
{:else}
	<h1 class="sr-only">Today</h1>
	<div class="flex flex-col gap-4">
		<TotalsCard {totals} {currency} />

		<div class="flex items-center justify-between gap-2">
			<h2 class="text-xl font-semibold">Entries</h2>
			<Button href={resolve('/entries/new')} class="hidden min-h-11 md:inline-flex">
				Add entry
			</Button>
		</div>

		{#if todays.length === 0}
			<Empty message="Nothing recorded today.">
				<Button href={resolve('/entries/new')} class="min-h-11">Add an entry</Button>
				{#if noRecords}
					<DemoControls />
				{/if}
			</Empty>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each todays as e (e.key)}
					<li>
						<EntryRow
							entry={e}
							customerName={e.customerId ? names.get(e.customerId) : undefined}
							{currency}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<!-- Thumb zone on phones: sits above the bottom navigation. -->
	<div class="fixed inset-x-0 bottom-16 z-10 flex justify-end p-3 md:hidden">
		<Button href={resolve('/entries/new')} class="min-h-14 px-6 text-base shadow-md">
			Add entry
		</Button>
	</div>
{/if}

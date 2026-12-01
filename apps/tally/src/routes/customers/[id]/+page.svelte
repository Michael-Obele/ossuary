<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import Empty from '#lib/components/Empty.svelte';
	import EntryRow from '#lib/components/EntryRow.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { currencyOf, customers, entries, circles, loadAll } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { owed, type Entry } from '#lib/ledger.js';
	import { toCustomer, toEntry } from '#lib/records.js';
	import { balanceWording, newestFirst } from '#lib/views.js';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	const id = $derived(page.params.id ?? '');
	const currency = $derived(currencyOf(circles.current));
	const customer = $derived(customers.current.find((r) => r.key === id));
	const name = $derived(customer ? toCustomer(customer).name : '');
	const all = $derived<Entry[]>(entries.current.map(toEntry));
	const balance = $derived(owed(id, all));
	const history = $derived(newestFirst(all.filter((e) => e.customerId === id)));
	const payHref = $derived(
		resolve('/entries/new') +
			`?type=payment&customer=${encodeURIComponent(id)}&from=${encodeURIComponent(`/customers/${id}`)}`
	);
</script>

{#if ossuary.status === 'no-circle'}
	<h1 class="text-2xl font-semibold">Customer</h1>
	<NoCircle />
{:else if load.failed}
	<p role="alert" class="rounded-md border border-border p-3">
		Could not read this customer. Nothing was changed. Reload the page and try again.
	</p>
{:else if !load.loaded}
	{#if load.slow}<ListSkeleton />{/if}
{:else if !customer}
	<h1 class="text-2xl font-semibold">Customer not found</h1>
	<Empty message="This customer is not on this device.">
		<Button href={resolve('/customers')} class="min-h-11">Back to customers</Button>
	</Empty>
{:else}
	<h1 class="text-2xl font-semibold">{name}</h1>

	<div class="mt-4 flex flex-col gap-4">
		<Card.Root>
			<Card.Content class="flex flex-col gap-3">
				<p class="text-2xl font-semibold tabular-nums">{balanceWording(balance, currency)}</p>
				<Button href={payHref} class="min-h-14 self-start text-base">Receive payment</Button>
			</Card.Content>
		</Card.Root>

		<section aria-labelledby="history-h">
			<h2 id="history-h" class="text-xl font-semibold">History</h2>
			<div class="mt-3">
				{#if history.length === 0}
					<Empty message="No entries for this customer yet." />
				{:else}
					<ul class="flex flex-col gap-2">
						{#each history as e (e.key)}
							<li><EntryRow entry={e} {currency} /></li>
						{/each}
					</ul>
				{/if}
			</div>
		</section>
	</div>
{/if}

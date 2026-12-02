<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import Empty from '#lib/components/Empty.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { currencyOf, customers, entries, circles, loadAll } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { toCustomer, toEntry } from '#lib/records.js';
	import { balanceWording, customerRows, matchesName } from '#lib/views.js';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	let query = $state('');
	const currency = $derived(currencyOf(circles.current));
	const rows = $derived(
		customerRows(customers.current.map(toCustomer), entries.current.map(toEntry))
	);
	const shown = $derived(rows.filter((r) => matchesName(r.name, query)));
</script>

<h1 class="text-2xl font-semibold">Customers</h1>

<div class="mt-4">
	{#if ossuary.status === 'no-circle'}
		<NoCircle />
	{:else if load.failed}
		<p role="alert" class="rounded-md border border-border p-3">
			Could not read your customers. Nothing was changed. Reload the page and try again.
		</p>
	{:else if !load.loaded}
		{#if load.slow}<ListSkeleton />{/if}
	{:else if rows.length === 0}
		<Empty message="No customers yet. A credit sale or a payment adds a customer to this list.">
			<Button href={resolve('/entries/new')} class="min-h-11">Add an entry</Button>
		</Empty>
	{:else}
		<div class="flex flex-col gap-2">
			<Label for="customer-search">Search customers</Label>
			<Input
				id="customer-search"
				type="search"
				class="min-h-11 text-base"
				placeholder="Type a name"
				autocomplete="off"
				bind:value={query}
			/>
		</div>

		<div class="mt-4" aria-live="polite">
			{#if shown.length === 0}
				<p class="text-muted-foreground">No customer matches “{query.trim()}”.</p>
			{:else}
				<ul class="flex flex-col border-t border-border">
					{#each shown as r (r.key)}
						<li>
							<a
								href={resolve('/customers/[id]', { id: r.key })}
								class="flex min-h-14 items-center justify-between gap-3 border-b border-border px-1 py-3 hover:bg-muted"
							>
								<span class="font-medium">{r.name}</span>
								<span class="text-right tabular-nums">{balanceWording(r.owedKobo, currency)}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</div>

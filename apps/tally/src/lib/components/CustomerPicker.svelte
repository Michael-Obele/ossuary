<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import Empty from './Empty.svelte';
	import { addCustomer } from '#lib/entry-actions.js';
	import { validateName } from '#lib/entry-form.js';
	import type { Customer } from '#lib/records.js';

	interface Props {
		customers: Customer[];
		/** Key of the chosen customer, or empty. */
		selected?: string;
		error?: string;
	}
	let { customers, selected = $bindable(''), error }: Props = $props();

	let query = $state('');
	let adding = $state(false);
	let addError = $state('');
	let saving = $state(false);

	const shown = $derived(
		customers.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()))
	);

	let newName = $state('');

	function startAdd() {
		addError = '';
		newName = query.trim();
		adding = true;
	}

	async function add(e: SubmitEvent) {
		e.preventDefault();
		const name = newName.trim();
		const problem = validateName(name);
		if (problem) {
			addError = problem;
			return;
		}
		saving = true;
		try {
			selected = await addCustomer(name);
			adding = false;
			query = '';
			newName = '';
		} catch {
			addError = 'Could not add the customer. Nothing was changed. Try again.';
		} finally {
			saving = false;
		}
	}
</script>

<div class="flex flex-col gap-2">
	<Label for="customer-search" class="text-base">Customer</Label>
	<Input
		id="customer-search"
		type="search"
		placeholder="Search by name"
		class="h-14 text-base"
		bind:value={query}
		aria-invalid={error ? true : undefined}
		aria-describedby={error ? 'customer-err' : undefined}
	/>

	{#if customers.length === 0}
		<Empty message="No customers yet. Add the first one.">
			<Button class="min-h-11" onclick={startAdd}>Add new customer</Button>
		</Empty>
	{:else}
		<ul class="flex max-h-72 flex-col gap-1 overflow-y-auto" aria-label="Customers">
			{#each shown as c (c.key)}
				<li>
					<Button
						type="button"
						variant={selected === c.key ? 'default' : 'ghost'}
						aria-pressed={selected === c.key}
						class="min-h-14 w-full justify-start text-base"
						onclick={() => (selected = c.key)}
					>
						{c.name}{selected === c.key ? ' (chosen)' : ''}
					</Button>
				</li>
			{:else}
				<li>
					<p class="p-2 text-muted-foreground">No customer matches "{query.trim()}".</p>
				</li>
			{/each}
		</ul>
		{#if !adding}
			<Button variant="outline" class="min-h-11 self-start" onclick={startAdd}>
				Add new customer
			</Button>
		{/if}
	{/if}

	{#if adding}
		<form onsubmit={add} novalidate class="flex flex-col gap-2 rounded-md border border-border p-3">
			<Label for="new-customer" class="text-base">New customer name</Label>
			<Input id="new-customer" class="h-14 text-base" bind:value={newName} autocomplete="off" />
			<div class="flex flex-wrap gap-2">
				<Button type="submit" class="min-h-11" disabled={saving}>
					{saving ? 'Saving…' : 'Save customer'}
				</Button>
				<Button type="button" variant="ghost" class="min-h-11" onclick={() => (adding = false)}>
					Cancel
				</Button>
			</div>
			{#if addError}<p role="alert" class="text-sm text-destructive">{addError}</p>{/if}
		</form>
	{/if}

	{#if error}<p id="customer-err" class="text-sm text-destructive">{error}</p>{/if}
</div>

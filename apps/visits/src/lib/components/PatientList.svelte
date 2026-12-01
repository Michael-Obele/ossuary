<script lang="ts">
	// Mounted once in the layout, so it stays on screen while a patient page changes.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import DemoControls from '#lib/components/DemoControls.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import PatientRow from '#lib/components/PatientRow.svelte';
	import { loadAll, patients, visits } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { lastVisitDates, sortByActivity, toPatient, toVisit } from '#lib/records.js';
	import { followUpKeys, searchPatients } from '#lib/rules.js';

	// One h1 per screen: the list is the page title only on the list route.
	const isList = $derived(page.route.id === '/');

	const load = new Load();
	let query = $state('');
	let onlyFollowUp = $state(false);

	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	const today = new Date().toISOString().slice(0, 10);
	const allVisits = $derived(visits.current.map(toVisit));
	const last = $derived(lastVisitDates(allVisits));
	const follow = $derived(followUpKeys(allVisits));
	const all = $derived(sortByActivity(patients.current.map(toPatient), last));
	const shown = $derived(
		searchPatients(all, query).filter((p) => !onlyFollowUp || follow.has(p.key))
	);
</script>

<div class="flex items-center justify-between gap-2">
	<svelte:element this={isList ? 'h1' : 'h2'} class="text-2xl font-semibold">
		Patients
	</svelte:element>
	{#if ossuary.status === 'ready'}
		<Button href={resolve('/patients/new')} class="min-h-11">Add patient</Button>
	{/if}
</div>

<div class="mt-4">
	{#if ossuary.status === 'no-circle'}
		<NoCircle />
	{:else if load.failed}
		<p role="alert" class="rounded-md border border-border p-3">
			Could not read the patients on this device. Nothing was changed. Reload the page and try
			again.
		</p>
	{:else if !load.loaded}
		{#if load.slow}<ListSkeleton />{/if}
	{:else if all.length === 0}
		<Empty message="No patients yet. Add the first one.">
			<Button href={resolve('/patients/new')} class="min-h-11">Add patient</Button>
			<DemoControls />
		</Empty>
	{:else}
		<div class="flex flex-wrap items-end gap-3">
			<div class="flex min-w-48 flex-1 flex-col gap-1.5">
				<Label for="search">Search by name or village</Label>
				<Input id="search" type="search" autocomplete="off" bind:value={query} />
			</div>
			<Button
				variant={onlyFollowUp ? 'default' : 'outline'}
				aria-pressed={onlyFollowUp}
				onclick={() => (onlyFollowUp = !onlyFollowUp)}
				class="min-h-11"
			>
				Follow up
			</Button>
		</div>
		<p class="mt-3 text-sm text-muted-foreground" aria-live="polite">
			{shown.length === 1 ? '1 patient' : `${shown.length} patients`}
		</p>
		{#if shown.length === 0}
			<Empty
				message={onlyFollowUp && !query ? 'No one needs a follow up.' : 'No patient matches.'}
			/>
		{:else}
			<ul class="mt-2 flex flex-col gap-2">
				{#each shown as p (p.key)}
					<li>
						<PatientRow
							patient={p}
							{today}
							lastVisit={last.get(p.key)}
							followUp={follow.has(p.key)}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>

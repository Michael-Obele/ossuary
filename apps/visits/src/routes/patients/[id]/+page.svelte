<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import Empty from '#lib/components/Empty.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import PatientEditor from '#lib/components/PatientEditor.svelte';
	import VisitRow from '#lib/components/VisitRow.svelte';
	import { loadAll, patients, visits } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { newestFirst, toPatient, toVisit } from '#lib/records.js';
	import { ageLabel, ageMonths } from '#lib/rules.js';
	import { voidVisit } from '#lib/visits.js';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	const saved = $derived(page.state.saved === 'visit');

	const today = new Date().toISOString().slice(0, 10);
	const id = $derived(page.params.id);
	const record = $derived(patients.current.find((r) => r.key === id));
	const patient = $derived(record ? toPatient(record) : undefined);
	const history = $derived(
		newestFirst(visits.current.map(toVisit).filter((v) => v.patientId === id))
	);
</script>

{#if ossuary.status === 'no-circle'}
	<NoCircle />
{:else if load.failed}
	<p role="alert" class="rounded-md border border-border p-3">
		Could not read this patient. Nothing was changed. Reload the page and try again.
	</p>
{:else if !load.loaded}
	{#if load.slow}<ListSkeleton />{/if}
{:else if !patient}
	<Empty message="This patient is not on this device.">
		<Button href={resolve('/')} class="min-h-11">Back to patients</Button>
	</Empty>
{:else}
	{#if saved}
		<p role="status" class="mb-3 rounded-md border border-border bg-muted p-3">Visit saved.</p>
	{/if}
	<h1 class="text-2xl font-semibold">{patient.name}</h1>
	<p class="text-muted-foreground">
		{patient.sex === 'f' ? 'Female' : 'Male'} · {ageLabel(ageMonths(patient.birthDate, today))}
	</p>

	<section class="mt-4" aria-label="Details">
		<PatientEditor {patient} />
	</section>

	<section class="mt-8" aria-labelledby="visits-h">
		<div class="flex items-center justify-between gap-2">
			<h2 id="visits-h" class="text-xl font-semibold">Visits</h2>
			<Button href="/visits/new?patient={patient.key}" class="min-h-11">Add visit</Button>
		</div>
		<div class="mt-3">
			{#if history.length === 0}
				<Empty message="No visits yet." />
			{:else}
				<ul class="flex flex-col gap-2">
					{#each history as v (v.key)}
						<li>
							<VisitRow
								visit={v}
								onvoid={(k: string) => voidVisit(ossuary.replica, k).then(() => {})}
							/>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>
{/if}

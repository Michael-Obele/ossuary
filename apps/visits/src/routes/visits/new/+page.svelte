<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { newRecordKey } from '@ossuary/core';
	import { Button } from '#lib/components/ui/button/index.js';
	import Empty from '#lib/components/Empty.svelte';
	import ListSkeleton from '#lib/components/ListSkeleton.svelte';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import VisitForm from '#lib/components/VisitForm.svelte';
	import { loadAll, patients } from '#lib/data.js';
	import { Load } from '#lib/delayed.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { toPatient } from '#lib/records.js';
	import { ageMonths } from '#lib/rules.js';
	import { visitFields, type VisitDraft } from '#lib/visit-form.js';

	const load = new Load();
	$effect(() => {
		if (ossuary.status === 'ready') void load.run(loadAll);
	});

	let saveError = $state('');

	const id = $derived(page.url.searchParams.get('patient') ?? '');
	const record = $derived(patients.current.find((r) => r.key === id));
	const patient = $derived(record ? toPatient(record) : undefined);
	const months = $derived(
		patient ? ageMonths(patient.birthDate, new Date().toISOString().slice(0, 10)) : 0
	);

	async function save(d: VisitDraft) {
		if (!patient) return;
		saveError = '';
		const at = new Date().toISOString();
		const withMuac = months >= 6 && months <= 59;
		try {
			await ossuary.replica.writeRecord(
				'visit',
				newRecordKey(),
				visitFields(d, patient.key, at, withMuac)
			);
		} catch {
			// The form keeps what was typed.
			saveError = 'Could not save. Nothing was changed. Try again.';
			return;
		}
		await goto(resolve('/patients/[id]', { id: patient.key }), { state: { saved: 'visit' } });
	}
</script>

<h1 class="text-2xl font-semibold">Add visit</h1>
<div class="mt-4">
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
		<p class="mb-4 text-muted-foreground">For {patient.name}</p>
		<VisitForm {months} onsave={save} {saveError} />
	{/if}
</div>

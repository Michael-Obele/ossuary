<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { newRecordKey } from '@ossuary/core';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import PatientForm from '#lib/components/PatientForm.svelte';
	import { ossuary } from '#lib/ossuary.js';
	import { birthDateFor, type PatientDraft } from '#lib/patient-form.js';

	let saveError = $state('');

	async function save(d: PatientDraft) {
		saveError = '';
		const key = newRecordKey();
		const fields: Record<string, unknown> = {
			name: d.name.trim(),
			sex: d.sex,
			birthDate: birthDateFor(
				Number(d.years || 0),
				Number(d.months || 0),
				new Date().toISOString().slice(0, 10)
			),
			village: d.village.trim()
		};
		if (d.phone.trim()) fields.phone = d.phone.trim();
		try {
			await ossuary.replica.writeRecord('patient', key, fields);
		} catch {
			// The form keeps what was typed.
			saveError = 'Could not save. Nothing was changed. Try again.';
			return;
		}
		await goto(resolve('/patients/[id]', { id: key }));
	}
</script>

<h1 class="text-2xl font-semibold">Add patient</h1>
<div class="mt-4">
	{#if ossuary.status === 'no-circle'}
		<NoCircle />
	{:else}
		<PatientForm onsave={save} {saveError} />
	{/if}
</div>

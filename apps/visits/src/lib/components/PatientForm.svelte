<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { validatePatient, type PatientDraft, type PatientErrors } from '#lib/patient-form.js';

	interface Props {
		onsave: (draft: PatientDraft) => Promise<void>;
		/** Shown under the form when a write fails. */
		saveError?: string;
	}
	let { onsave, saveError = '' }: Props = $props();

	let draft = $state<PatientDraft>({
		name: '',
		sex: '',
		years: '',
		months: '',
		village: '',
		phone: ''
	});
	let errors = $state<PatientErrors>({});
	let saving = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		errors = validatePatient(draft);
		if (Object.keys(errors).length > 0) return;
		saving = true;
		try {
			await onsave(draft);
		} finally {
			saving = false;
		}
	}
</script>

{#snippet err(id: string, msg: string | undefined)}
	{#if msg}<p id="{id}-err" class="text-sm text-destructive">{msg}</p>{/if}
{/snippet}

<form onsubmit={submit} novalidate class="flex flex-col gap-4">
	<div class="flex flex-col gap-1.5">
		<Label for="name">Name</Label>
		<Input
			id="name"
			autocomplete="off"
			bind:value={draft.name}
			aria-invalid={errors.name ? true : undefined}
			aria-describedby={errors.name ? 'name-err' : undefined}
		/>
		{@render err('name', errors.name)}
	</div>

	<fieldset class="flex flex-col gap-1.5" aria-describedby={errors.sex ? 'sex-err' : undefined}>
		<legend class="text-sm font-medium">Sex</legend>
		<div class="flex gap-4">
			{#each [['f', 'Female'], ['m', 'Male']] as [value, label] (value)}
				<label class="flex min-h-11 items-center gap-2">
					<input type="radio" name="sex" {value} bind:group={draft.sex} class="size-5" />
					{label}
				</label>
			{/each}
		</div>
		{@render err('sex', errors.sex)}
	</fieldset>

	<fieldset class="flex flex-col gap-1.5">
		<legend class="text-sm font-medium">Age</legend>
		<div class="flex gap-3">
			<div class="flex flex-1 flex-col gap-1.5">
				<Label for="years">Years</Label>
				<Input
					id="years"
					inputmode="numeric"
					bind:value={draft.years}
					aria-invalid={errors.years ? true : undefined}
					aria-describedby={errors.years ? 'years-err' : undefined}
				/>
				{@render err('years', errors.years)}
			</div>
			<div class="flex flex-1 flex-col gap-1.5">
				<Label for="months">Months</Label>
				<Input
					id="months"
					inputmode="numeric"
					bind:value={draft.months}
					aria-invalid={errors.months ? true : undefined}
					aria-describedby={errors.months ? 'months-err' : undefined}
				/>
				{@render err('months', errors.months)}
			</div>
		</div>
	</fieldset>

	<div class="flex flex-col gap-1.5">
		<Label for="village">Village</Label>
		<Input
			id="village"
			bind:value={draft.village}
			aria-invalid={errors.village ? true : undefined}
			aria-describedby={errors.village ? 'village-err' : undefined}
		/>
		{@render err('village', errors.village)}
	</div>

	<div class="flex flex-col gap-1.5">
		<Label for="phone">Phone (optional)</Label>
		<Input
			id="phone"
			type="tel"
			bind:value={draft.phone}
			aria-invalid={errors.phone ? true : undefined}
			aria-describedby={errors.phone ? 'phone-err' : undefined}
		/>
		{@render err('phone', errors.phone)}
	</div>

	{#if saveError}
		<p role="alert" class="rounded-md border border-border p-3">{saveError}</p>
	{/if}

	<Button type="submit" disabled={saving} class="min-h-11 self-start">
		{saving ? 'Saving…' : 'Save patient'}
	</Button>
</form>

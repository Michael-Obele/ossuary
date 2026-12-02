<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import MuacBadge from './MuacBadge.svelte';
	import TempFlag from './TempFlag.svelte';
	import { NOTES_MAX_BYTES, SYMPTOMS, type Symptom } from '#lib/collections.js';
	import { highTemp, muacBand } from '#lib/rules.js';
	import {
		noteBytes,
		parseOneDecimal,
		SYMPTOM_LABELS,
		validateVisit,
		type VisitDraft,
		type VisitErrors
	} from '#lib/visit-form.js';

	interface Props {
		/** Patient age in whole months. MUAC is asked for 6 to 59. */
		months: number;
		onsave: (draft: VisitDraft) => Promise<void>;
		/** Shown under the form when a write fails. */
		saveError?: string;
	}
	let { months, onsave, saveError = '' }: Props = $props();

	const needsMuac = $derived(months >= 6 && months <= 59);

	let draft = $state<VisitDraft>({
		weight: '',
		temp: '',
		muac: '',
		symptoms: [],
		notes: '',
		referred: false
	});
	let errors = $state<VisitErrors>({});
	let saving = $state(false);

	const temp = $derived(parseOneDecimal(draft.temp));
	const muac = $derived(/^\d{2,3}$/.test(draft.muac.trim()) ? Number(draft.muac) : null);
	const band = $derived(muac === null ? null : muacBand(muac, months));
	const used = $derived(noteBytes(draft.notes));

	function toggle(s: Symptom) {
		draft.symptoms = draft.symptoms.includes(s)
			? draft.symptoms.filter((x) => x !== s)
			: [...draft.symptoms, s];
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		errors = validateVisit(draft, needsMuac);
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
		<Label for="weight">Weight (kg)</Label>
		<Input
			id="weight"
			inputmode="decimal"
			bind:value={draft.weight}
			aria-invalid={errors.weight ? true : undefined}
			aria-describedby={errors.weight ? 'weight-err' : undefined}
		/>
		{@render err('weight', errors.weight)}
	</div>

	<div class="flex flex-col gap-1.5">
		<Label for="temp">Temperature (°C)</Label>
		<Input
			id="temp"
			inputmode="decimal"
			bind:value={draft.temp}
			aria-invalid={errors.temp ? true : undefined}
			aria-describedby={errors.temp ? 'temp-err' : undefined}
		/>
		{@render err('temp', errors.temp)}
		<div aria-live="polite">
			{#if temp !== null && highTemp(temp)}<TempFlag />{/if}
		</div>
	</div>

	{#if needsMuac}
		<div class="flex flex-col gap-1.5">
			<Label for="muac">MUAC (mm)</Label>
			<Input
				id="muac"
				inputmode="numeric"
				bind:value={draft.muac}
				aria-invalid={errors.muac ? true : undefined}
				aria-describedby={errors.muac ? 'muac-err' : undefined}
			/>
			{@render err('muac', errors.muac)}
			<div aria-live="polite">
				{#if band}<MuacBadge {band} />{/if}
			</div>
		</div>
	{/if}

	<fieldset class="flex flex-col gap-1.5">
		<legend class="text-sm font-medium">Symptoms</legend>
		<div class="grid grid-cols-2 gap-2">
			{#each SYMPTOMS as s (s)}
				<Button
					type="button"
					variant={draft.symptoms.includes(s) ? 'default' : 'outline'}
					aria-pressed={draft.symptoms.includes(s)}
					class="min-h-12"
					onclick={() => toggle(s)}
				>
					{SYMPTOM_LABELS[s]}
				</Button>
			{/each}
		</div>
	</fieldset>

	<div class="flex flex-col gap-1.5">
		<Label for="notes">Notes (optional)</Label>
		<Textarea
			id="notes"
			rows={3}
			bind:value={draft.notes}
			aria-invalid={errors.notes ? true : undefined}
			aria-describedby={errors.notes ? 'notes-err notes-count' : 'notes-count'}
		/>
		<p id="notes-count" class="text-sm text-muted-foreground">
			{used} of {NOTES_MAX_BYTES} letters used
		</p>
		{@render err('notes', errors.notes)}
	</div>

	<div class="flex min-h-11 items-center gap-3">
		<Switch id="refer" bind:checked={draft.referred} />
		<Label for="refer">Refer this patient</Label>
	</div>

	{#if saveError}
		<p role="alert" class="rounded-md border border-border p-3">{saveError}</p>
	{/if}

	<Button type="submit" disabled={saving} class="min-h-11 self-start">
		{saving ? 'Saving…' : 'Save visit'}
	</Button>
</form>

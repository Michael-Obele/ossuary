<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { ossuary } from '#lib/ossuary.js';
	import { validateName, validatePhone, validateVillage } from '#lib/patient-form.js';
	import type { Patient } from '#lib/records.js';

	const FIELDS = ['name', 'village', 'phone'] as const;
	type Field = (typeof FIELDS)[number];
	const LABELS: Record<Field, string> = {
		name: 'Name',
		village: 'Village',
		phone: 'Phone (optional)'
	};
	const CHECK: Record<Field, (s: string) => string | undefined> = {
		name: validateName,
		village: validateVillage,
		phone: validatePhone
	};

	let { patient }: { patient: Patient } = $props();

	const start = untrack(() => ({
		name: patient.name,
		village: patient.village,
		phone: patient.phone
	}));
	let draft = $state({ ...start });
	// What the record held when we last looked, to spot a change that came from another device.
	let seen = { ...start };
	let dirty = $state<Record<Field, boolean>>({ name: false, village: false, phone: false });
	let updated = $state<Record<Field, boolean>>({ name: false, village: false, phone: false });
	let errors = $state<Partial<Record<Field, string>>>({});
	let saveError = $state('');
	let saved = $state(false);
	let saving = $state(false);

	$effect(() => {
		for (const f of FIELDS) {
			const now = patient[f];
			if (now === seen[f]) continue;
			seen[f] = now;
			if (ossuary.isChanged('patient', patient.key)) updated[f] = true;
			if (!dirty[f]) draft[f] = now;
		}
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		saved = false;
		saveError = '';
		errors = {};
		for (const f of FIELDS) {
			const msg = CHECK[f](draft[f]);
			if (msg) errors[f] = msg;
		}
		if (Object.keys(errors).length > 0) return;
		saving = true;
		try {
			for (const f of FIELDS) {
				const value = draft[f].trim();
				if (value === patient[f]) continue;
				// An emptied phone cannot be unset, and the schema needs a real number, so it is kept.
				if (f === 'phone' && !value) continue;
				seen[f] = value;
				await ossuary.replica.write('patient', patient.key, f, value);
				dirty[f] = false;
				updated[f] = false;
			}
			saved = true;
		} catch {
			saveError = 'Could not save. Nothing was changed. Try again.';
		} finally {
			saving = false;
		}
	}
</script>

<form onsubmit={save} novalidate class="flex flex-col gap-4">
	{#each FIELDS as f (f)}
		<div class="flex flex-col gap-1.5">
			<div class="flex flex-wrap items-center gap-2">
				<Label for="f-{f}">{LABELS[f]}</Label>
				{#if updated[f]}
					<span class="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium">
						Updated on another device
					</span>
				{/if}
			</div>
			<Input
				id="f-{f}"
				bind:value={draft[f]}
				oninput={() => ((dirty[f] = true), (saved = false))}
				aria-invalid={errors[f] ? true : undefined}
				aria-describedby={errors[f] ? `f-${f}-err` : undefined}
			/>
			{#if errors[f]}<p id="f-{f}-err" class="text-sm text-destructive">{errors[f]}</p>{/if}
		</div>
	{/each}
	{#if saveError}<p role="alert" class="rounded-md border border-border p-3">{saveError}</p>{/if}
	<p role="status" class="text-sm">{saved ? 'Saved.' : ''}</p>
	<Button type="submit" disabled={saving} class="min-h-11 self-start">
		{saving ? 'Saving…' : 'Save changes'}
	</Button>
</form>

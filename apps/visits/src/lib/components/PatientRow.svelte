<script lang="ts">
	import { resolve } from '$app/paths';
	import { ageLabel, ageMonths } from '#lib/rules.js';
	import type { Patient } from '#lib/records.js';

	interface Props {
		patient: Patient;
		today: string;
		lastVisit?: string;
		followUp?: boolean;
	}
	let { patient, today, lastVisit, followUp = false }: Props = $props();
</script>

<a
	href={resolve('/patients/[id]', { id: patient.key })}
	class="flex min-h-14 flex-col gap-0.5 rounded-md border border-border p-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
>
	<span class="flex flex-wrap items-center gap-2">
		<span class="font-medium">{patient.name}</span>
		{#if followUp}
			<span class="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium">
				Follow up
			</span>
		{/if}
	</span>
	<span class="text-sm text-muted-foreground">
		{ageLabel(ageMonths(patient.birthDate, today))} · {patient.village} · {lastVisit
			? `Last visit ${lastVisit}`
			: 'No visits yet'}
	</span>
</a>

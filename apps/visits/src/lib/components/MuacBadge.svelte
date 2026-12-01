<script lang="ts">
	import AlertIcon from '@lucide/svelte/icons/triangle-alert';
	import CheckIcon from '@lucide/svelte/icons/circle-check';
	import MinusIcon from '@lucide/svelte/icons/circle-alert';
	import type { MuacBand } from '#lib/rules.js';

	let { band }: { band: MuacBand } = $props();
	const label = { severe: 'Severe', moderate: 'Moderate', normal: 'Normal' } as const;
</script>

<span
	class="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-sm font-medium"
>
	{#if band === 'severe'}
		<AlertIcon class="size-4" aria-hidden="true" />
	{:else if band === 'moderate'}
		<MinusIcon class="size-4" aria-hidden="true" />
	{:else}
		<CheckIcon class="size-4" aria-hidden="true" />
	{/if}
	MUAC: {label[band]}
</span>

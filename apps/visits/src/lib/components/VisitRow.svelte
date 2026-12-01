<script lang="ts">
	import TempFlag from './TempFlag.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { highTemp } from '#lib/rules.js';
	import type { Visit } from '#lib/records.js';

	interface Props {
		visit: Visit;
		/** Writes `voided`. Rejects when the write fails. */
		onvoid?: (key: string) => Promise<void>;
	}
	let { visit, onvoid }: Props = $props();

	let open = $state(false);
	let busy = $state(false);
	let error = $state('');

	async function confirmVoid() {
		busy = true;
		error = '';
		try {
			await onvoid?.(visit.key);
			open = false;
		} catch {
			error = 'Could not void. Nothing was changed. Try again.';
		} finally {
			busy = false;
		}
	}
</script>

<div
	class="flex flex-col gap-1 rounded-md border border-border p-3 {visit.voided ? 'opacity-60' : ''}"
>
	<div class="flex flex-wrap items-center gap-2">
		<span class="font-medium {visit.voided ? 'line-through' : ''}">{visit.at.slice(0, 10)}</span>
		<span class="text-sm text-muted-foreground">{visit.weightKg} kg · {visit.tempC} °C</span>
		{#if visit.voided}
			<span class="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium">
				Voided
			</span>
		{:else}
			{#if highTemp(visit.tempC)}<TempFlag />{/if}
			{#if visit.referred}
				<span class="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium">
					Referred
				</span>
			{/if}
		{/if}
	</div>
	{#if visit.notes}<p class="text-sm">{visit.notes}</p>{/if}
	{#if onvoid && !visit.voided}
		<Dialog.Root bind:open>
			<Dialog.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" class="mt-1 min-h-11 self-start">
						Void this visit
					</Button>
				{/snippet}
			</Dialog.Trigger>
			<Dialog.Content>
				<Dialog.Header>
					<Dialog.Title>Void this visit?</Dialog.Title>
					<Dialog.Description>
						The visit stays in the list, marked Voided. It no longer counts for follow up. You
						cannot undo this.
					</Dialog.Description>
				</Dialog.Header>
				{#if error}<p role="alert" class="text-sm text-destructive">{error}</p>{/if}
				<Dialog.Footer>
					<Button variant="outline" class="min-h-11" onclick={() => (open = false)}>Keep it</Button>
					<Button class="min-h-11" disabled={busy} onclick={confirmVoid}>
						{busy ? 'Voiding…' : 'Void visit'}
					</Button>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
	{/if}
</div>

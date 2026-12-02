<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { demoState } from '#lib/demo-state.svelte.js';
	import { resolve } from '$app/paths';
	import { loadAll } from '#lib/data.js';

	let { onDone }: { onDone?: () => void } = $props();

	let busy = $state(false);
	let error = $state('');
	let done = $state('');

	async function run(kind: 'load' | 'remove') {
		busy = true;
		error = done = '';
		try {
			if (kind === 'load') await demoState.load();
			else await demoState.remove();
			await loadAll();
			done = kind === 'load' ? 'Demo data loaded.' : 'Demo data removed.';
			onDone?.();
		} catch {
			error = 'Could not change the demo data. Nothing else was touched. Try again.';
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex flex-wrap items-center gap-2">
	{#if demoMode.on}
		<Button href={resolve('/circle')} class="min-h-11">Start or join a circle</Button>
	{:else if demoState.on}
		<Button variant="outline" class="min-h-11" disabled={busy} onclick={() => run('remove')}>
			{busy ? 'Removing…' : 'Remove demo data'}
		</Button>
	{:else}
		<Button class="min-h-11" disabled={busy} onclick={() => run('load')}>
			{busy ? 'Loading…' : 'Load demo data'}
		</Button>
	{/if}
</div>
{#if done}<p role="status" class="mt-2 text-sm">{done}</p>{/if}
{#if error}<p role="alert" class="mt-2 text-sm text-destructive">{error}</p>{/if}

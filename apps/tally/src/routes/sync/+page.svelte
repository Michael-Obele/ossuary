<script lang="ts">
	import { page } from '$app/state';
	import { LeaveDemo, SyncScreen, type LeaveIntent } from '@ossuary/kit';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import SyncTotals from '#lib/components/SyncTotals.svelte';
	import { APP, ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Sync</h1>

{#if demoMode.on}
	<LeaveDemo {ossuary} app={APP} onleft={(i: LeaveIntent) => demoMode.left(i)} />
{:else if ossuary.status === 'no-circle'}
	<NoCircle />
{:else if ossuary.status === 'ready'}
	<SyncScreen {ossuary} calm joined={page.url.searchParams.get('joined') === '1'}>
		{#snippet holds()}<SyncTotals />{/snippet}
	</SyncScreen>
{/if}

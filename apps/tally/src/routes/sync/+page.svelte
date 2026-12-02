<script lang="ts">
	import { page } from '$app/state';
	import { SyncScreen } from '@ossuary/kit';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import SyncTotals from '#lib/components/SyncTotals.svelte';
	import { ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Sync</h1>

{#if ossuary.status === 'no-circle'}
	<NoCircle />
{:else if ossuary.status === 'ready'}
	<SyncScreen {ossuary} calm joined={page.url.searchParams.get('joined') === '1'}>
		{#snippet holds()}<SyncTotals />{/snippet}
	</SyncScreen>
{/if}

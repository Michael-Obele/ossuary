<script lang="ts">
	import { SyncScreen } from '@ossuary/kit';
	import NoCircle from '#lib/components/NoCircle.svelte';
	import { ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Sync</h1>

{#if ossuary.status === 'no-circle'}
	<NoCircle />
{:else if ossuary.status === 'ready'}
	<SyncScreen {ossuary} />
{/if}

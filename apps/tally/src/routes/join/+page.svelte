<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { JoinCircle, JoinHandler } from '@ossuary/kit';
	import { ossuary } from '#lib/ossuary.js';

	const onjoined = () => goto(resolve('/sync?joined=1'));
</script>

<h1 class="sr-only">Join a circle</h1>

{#if page.url.hash}
	<JoinHandler {ossuary} link={page.url.hash} {onjoined} />
{:else}
	<JoinCircle {ossuary} {onjoined} />
{/if}

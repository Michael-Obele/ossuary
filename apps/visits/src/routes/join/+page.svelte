<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { JoinCircle, JoinHandler, LeaveDemo, type LeaveIntent } from '@ossuary/kit';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { APP, ossuary } from '#lib/ossuary.js';

	const onjoined = () => goto(resolve('/sync?joined=1'));
</script>

<h1 class="sr-only">Join a circle</h1>

{#if demoMode.on}
	<LeaveDemo {ossuary} app={APP} intent="join" onleft={(i: LeaveIntent) => demoMode.left(i)} />
{:else if page.url.hash}
	<JoinHandler {ossuary} link={page.url.hash} {onjoined} />
{:else}
	<JoinCircle {ossuary} {onjoined} />
{/if}

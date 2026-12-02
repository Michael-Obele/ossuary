<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { LeaveDemo, PairScreen, type LeaveIntent } from '@ossuary/kit';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { APP, ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Circle</h1>

{#if demoMode.on}
	<LeaveDemo {ossuary} app={APP} intent="start" onleft={(i: LeaveIntent) => demoMode.left(i)} />
{:else}
	<PairScreen
		{ossuary}
		defaultCircleName="Team visits"
		onjoined={() => goto(resolve('/sync?joined=1'))}
	/>
{/if}

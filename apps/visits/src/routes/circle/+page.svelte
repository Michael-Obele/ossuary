<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { PairScreen } from '@ossuary/kit';
	import { ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Circle</h1>

<PairScreen
	{ossuary}
	defaultCircleName="Team visits"
	onjoined={() => goto(resolve('/sync?joined=1'))}
/>

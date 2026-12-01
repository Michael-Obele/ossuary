<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { JoinHandler } from '@ossuary/kit';
	import { ossuary } from '#lib/ossuary.js';
</script>

<h1 class="sr-only">Join a circle</h1>

<JoinHandler {ossuary} link={page.url.hash} onjoined={() => goto(resolve('/'))} />

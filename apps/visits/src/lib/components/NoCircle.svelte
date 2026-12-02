<script lang="ts">
	import Empty from './Empty.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { resolve } from '$app/paths';
</script>

<Empty message="This device is not in a circle yet. Start or join one, then you can save patients.">
	<Button href={resolve('/circle')} class="min-h-11">Start a circle</Button>
	<Button href={resolve('/join')} variant="outline" class="min-h-11">Join a circle</Button>
</Empty>

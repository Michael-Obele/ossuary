<script lang="ts">
	import Empty from './Empty.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
</script>

<Empty message="This device is not in a circle yet. Make or join one, then you can save patients.">
	<Button href="/circle" class="min-h-11">Open Circle</Button>
</Empty>

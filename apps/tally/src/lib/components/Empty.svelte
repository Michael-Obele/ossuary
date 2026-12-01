<script lang="ts">
	import type { Snippet } from 'svelte';

	let { message, children }: { message: string; children?: Snippet } = $props();
</script>

<div class="flex flex-col items-start gap-3 rounded-md border border-dashed border-border p-4">
	<p>{message}</p>
	{#if children}
		<div class="flex flex-wrap gap-2">{@render children()}</div>
	{/if}
</div>

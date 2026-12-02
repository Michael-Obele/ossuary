<script lang="ts">
	import Welcome from '#lib/components/Welcome.svelte';
	import { ossuary } from '#lib/ossuary.js';
</script>

<!-- The list itself lives in the layout. On wide screens this fills the right column. -->
{#if ossuary.status === 'no-circle'}
	<Welcome />
{:else}
	<p class="hidden text-muted-foreground md:block">
		Choose a patient on the left to see their record.
	</p>
{/if}

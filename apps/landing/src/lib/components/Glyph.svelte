<script lang="ts">
	// The two app marks, drawn on the same 512 grid as each app's icon.svg.
	let { app, class: className = 'size-16' }: { app: 'visits' | 'tally'; class?: string } = $props();
</script>

<svg viewBox="0 0 512 512" class={className} aria-hidden="true">
	{#if app === 'visits'}
		<path
			d="M256 100 L420 244 L420 412 L320 412 L320 336 A64 64 0 0 0 192 336 L192 412 L92 412 L92 244 Z"
			fill="currentColor"
			stroke="currentColor"
			stroke-width="32"
			stroke-linejoin="round"
		/>
	{:else}
		<g stroke-linecap="round" fill="none" stroke="currentColor" stroke-width="48">
			<line x1="112" y1="130" x2="112" y2="382" />
			<line x1="208" y1="130" x2="208" y2="382" />
			<line x1="304" y1="130" x2="304" y2="382" />
			<line x1="400" y1="130" x2="400" y2="382" />
			<line x1="92" y1="340" x2="420" y2="172" />
		</g>
	{/if}
</svg>

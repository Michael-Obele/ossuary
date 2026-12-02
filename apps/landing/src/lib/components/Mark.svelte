<script lang="ts">
	// The page's own mark: two doors and two arrows between them. The apps' marks stay in the cards.
	let { class: className = 'size-8' }: { class?: string } = $props();
</script>

<svg viewBox="0 0 64 64" class={className} aria-hidden="true">
	<path d="M6 52V30a11 11 0 0 1 22 0v22Z" class="fill-visits" />
	<path d="M36 52V30a11 11 0 0 1 22 0v22Z" class="fill-tally" />
	<g
		fill="none"
		stroke="currentColor"
		stroke-width="3"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d="M29 36h6m-2-2.5 2.5 2.5-2.5 2.5" />
		<path d="M35 44h-6m2-2.5L28.5 44l2.5 2.5" />
	</g>
</svg>

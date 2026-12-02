<script lang="ts">
	// The page's own mark, the same drawing as static/icon.svg: two doors and two arrows.
	let { class: className = 'size-9' }: { class?: string } = $props();
</script>

<svg viewBox="0 0 512 512" class={className} aria-hidden="true">
	<rect width="512" height="512" rx="112" fill="#12292b" />
	<path d="M84 396V240a68 68 0 0 1 136 0v156Z" fill="#5ed6cf" />
	<path d="M292 396V240a68 68 0 0 1 136 0v156Z" fill="#ffb84d" />
	<circle cx="198" cy="330" r="12" fill="#12292b" />
	<circle cx="314" cy="330" r="12" fill="#12292b" />
	<g fill="none" stroke="#fff8eb" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
		<path d="M236 288h40m-14-18 18 18-18 18" />
		<path d="M276 352h-40m14-18-18 18 18 18" />
	</g>
</svg>

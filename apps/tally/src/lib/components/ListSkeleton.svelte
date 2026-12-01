<!-- Shown only after 200 ms. The pulse stops under reduced motion. -->
<div class="flex flex-col gap-2" role="status" aria-label="Loading">
	{#each [0, 1, 2, 3] as n (n)}
		<div class="h-14 rounded-md bg-muted motion-safe:animate-pulse"></div>
	{/each}
</div>

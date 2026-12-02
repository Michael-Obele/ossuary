<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { Lock, Smartphone } from '@lucide/svelte';
	import type { AnimatedBeamProps } from '#lib/components/magic/animated-beam/types.js';

	// The one animated effect on the page. It shows which way a sealed message travels, so it
	// earns its place. The beam code loads only when this block scrolls into view, and never
	// for a person who asked for less motion: they see the same picture standing still.
	let container: HTMLDivElement | null = $state(null);
	let from: HTMLDivElement | null = $state(null);
	let to: HTMLDivElement | null = $state(null);
	let Beam: Component<AnimatedBeamProps> | null = $state(null);

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || !container) return;
		const watcher = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				watcher.disconnect();
				void import('#lib/components/magic/animated-beam/animated-beam.svelte').then((m) => {
					Beam = m.default;
				});
			},
			{ rootMargin: '200px' }
		);
		watcher.observe(container);
		return () => watcher.disconnect();
	});
</script>

<div
	bind:this={container}
	class="relative flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-7 sm:px-12"
	aria-hidden="true"
>
	<div
		bind:this={from}
		class="z-10 flex size-16 items-center justify-center rounded-2xl border border-border bg-background text-visits"
	>
		<Smartphone class="size-8" strokeWidth={1.75} />
	</div>
	<!-- The dashed line is always there. The beam, when loaded, travels along it. -->
	<div class="relative mx-3 flex flex-1 items-center">
		<span class="block h-0 w-full border-t-2 border-dashed border-border"></span>
		<span
			class="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium whitespace-nowrap text-secondary-foreground"
		>
			<Lock class="size-3" />
			Sealed message
		</span>
	</div>
	<div
		bind:this={to}
		class="z-10 flex size-16 items-center justify-center rounded-2xl border border-border bg-background text-tally"
	>
		<Smartphone class="size-8" strokeWidth={1.75} />
	</div>
	{#if Beam}
		<Beam
			containerRef={container}
			fromRef={from}
			toRef={to}
			duration={3.5}
			startXOffset={32}
			endXOffset={-32}
			pathColor="var(--border)"
			pathOpacity={0}
			gradientStartColor="var(--visits)"
			gradientStopColor="var(--tally)"
		/>
	{/if}
</div>

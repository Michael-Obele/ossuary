<script lang="ts">
	import { ArrowUpRight, Download } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';
	import { isPlaceholder } from '#lib/links.js';
	import Glyph from './Glyph.svelte';

	type Props = {
		app: 'visits' | 'tally';
		name: string;
		line: string;
		webUrl: string;
		apkUrl: string;
		/** Set after mount on an Android phone, so the app comes first there. */
		android?: boolean;
	};
	let { app, name, line, webUrl, apkUrl, android = false }: Props = $props();

	const final = $derived(!isPlaceholder(webUrl));

	// Full class names, so Tailwind can see them.
	const looks = {
		visits: {
			head: 'bg-visits/12',
			door: 'bg-visits text-visits-foreground',
			title: 'text-visits',
			fill: 'bg-visits text-visits-foreground hover:bg-visits/85',
			line: 'border-visits text-visits hover:bg-visits/10'
		},
		tally: {
			head: 'bg-tally/12',
			door: 'bg-tally text-tally-foreground',
			title: 'text-tally',
			fill: 'bg-tally text-tally-foreground hover:bg-tally/85',
			line: 'border-tally text-tally hover:bg-tally/10'
		}
	};
	const look = $derived(looks[app]);

	const big = 'h-11 w-full text-base';
</script>

<Card.Root class="gap-0 py-0 ring-border" data-app={app}>
	<div class={cn('flex items-center gap-4 px-5 py-4', look.head)}>
		<!-- The door: an arch with the app's own mark inside. -->
		<div
			class={cn(
				'flex h-16 w-14 shrink-0 items-end justify-center rounded-t-full rounded-b-md pb-2',
				look.door
			)}
		>
			<Glyph {app} class="size-10" />
		</div>
		<div class="min-w-0">
			<h2 class={cn('text-3xl leading-none font-bold tracking-tight', look.title)}>{name}</h2>
			<p class="mt-1.5 text-sm text-foreground">{line}</p>
		</div>
	</div>
	<Card.Content class="flex flex-col gap-2.5 p-5">
		<Button
			href={webUrl}
			class={cn(big, android ? cn('border bg-background', look.line) : look.fill)}
			aria-describedby={final ? undefined : `${app}-not-final`}
		>
			{final ? `Open ${name}` : `Open ${name} (link coming)`}
			<ArrowUpRight aria-hidden="true" />
		</Button>
		<Button
			href={apkUrl}
			target="_blank"
			rel="noopener noreferrer"
			class={cn(big, android ? look.fill : cn('border bg-background', look.line))}
		>
			<Download aria-hidden="true" />
			Download for Android
		</Button>
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			{#if !final}
				<Badge variant="outline" class="shrink-0">Not final</Badge>
				<span id="{app}-not-final">
					This link opens the project page until the web address is ready.
				</span>
			{:else}
				<span>Opens in this tab. The download opens in a new one.</span>
			{/if}
		</p>
	</Card.Content>
</Card.Root>

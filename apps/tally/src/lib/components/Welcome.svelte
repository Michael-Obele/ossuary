<script lang="ts">
	// First screen on a device with no circle. The words live in the kit so both apps say the same.
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { WELCOME } from '@ossuary/kit';
	import ServerOffIcon from '@lucide/svelte/icons/server-off';
	import ShareIcon from '@lucide/svelte/icons/share-2';
	import SmartphoneIcon from '@lucide/svelte/icons/smartphone';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { demoMode } from '#lib/demo-mode.svelte.js';

	let failed = $state(false);

	const icons = [SmartphoneIcon, ShareIcon, ServerOffIcon];

	function alone() {
		failed = !demoMode.start();
	}
</script>

<div class="mx-auto flex min-h-[70dvh] max-w-md items-center">
	<Card.Root class="w-full">
		<Card.Header class="gap-3">
			<img src="/icon.svg" alt="" width="48" height="48" class="size-12 rounded-xl" />
			<Card.Title>
				<h1 class="text-2xl font-semibold">Tally</h1>
			</Card.Title>
			<Card.Description class="text-base">
				A cash and credit ledger for your stall, with or without a signal.
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-6">
			<ul class="flex flex-col gap-3">
				{#each WELCOME.lines as line, i (line)}
					{@const Icon = icons[i]}
					<li class="flex items-start gap-3">
						<Icon class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
						<span>{line}</span>
					</li>
				{/each}
			</ul>

			<div class="flex flex-col gap-2">
				<Button class="min-h-12 text-base" onclick={() => goto(resolve('/circle'))}>
					{WELCOME.start}
				</Button>
				<p class="text-center text-sm text-muted-foreground">{WELCOME.startHint}</p>
				<Button
					variant="outline"
					class="mt-2 min-h-12 text-base"
					onclick={() => goto(resolve('/join'))}
				>
					{WELCOME.join}
				</Button>
				<p class="text-center text-sm text-muted-foreground">{WELCOME.joinHint}</p>
			</div>
		</Card.Content>
		<Card.Footer class="flex-col items-center gap-1 border-t border-border pt-6">
			<button
				type="button"
				class="min-h-11 rounded-md px-3 text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				onclick={alone}
			>
				{WELCOME.alone}
			</button>
			<p class="text-center text-sm text-muted-foreground">{WELCOME.aloneHint}</p>
			{#if failed}
				<p role="alert" class="text-center text-sm text-destructive">{WELCOME.aloneFailed}</p>
			{/if}
		</Card.Footer>
	</Card.Root>
</div>

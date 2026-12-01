<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { TYPE_OPTIONS } from '#lib/entry-form.js';
	import { cn } from '#lib/utils.js';
	import type { EntryType } from '#lib/collections.js';

	let { value = $bindable<EntryType>('sale_cash') }: { value?: EntryType } = $props();
</script>

<!-- Buttons with aria-pressed: each choice is one tap and read out by its name. -->
<div role="group" aria-label="Entry type" class="grid grid-cols-2 gap-2">
	{#each TYPE_OPTIONS as opt (opt.value)}
		<Button
			type="button"
			variant={value === opt.value ? 'default' : 'outline'}
			aria-pressed={value === opt.value}
			class={cn('min-h-14 text-base whitespace-normal')}
			onclick={() => (value = opt.value)}
		>
			{opt.label}
		</Button>
	{/each}
</div>

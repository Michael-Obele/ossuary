<script lang="ts">
	import DeviceBeam from './DeviceBeam.svelte';

	const steps = [
		{
			title: 'Start a circle',
			text: 'A circle is the group of devices that share the same records.'
		},
		{
			title: 'Add a second device',
			text: 'Open a link, type a code, or point its camera at the first screen.'
		},
		{
			title: 'Records travel as sealed messages',
			text: 'Each message is locked. Send it as an animated QR code, a file or a text message.'
		},
		{
			title: 'No server',
			text: 'Nothing is stored anywhere else. There is no account to make.'
		}
	];
</script>

<section aria-labelledby="how-title" class="flex flex-col gap-5">
	<h2 id="how-title" class="text-2xl font-bold tracking-tight">How it works</h2>
	<div class="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-10">
		<div class="lg:order-2">
			<DeviceBeam />
		</div>
		<ol class="flex flex-col gap-4">
			{#each steps as step, i (step.title)}
				<li class="flex gap-3">
					<span
						class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-sm font-bold"
						aria-hidden="true"
					>
						{i + 1}
					</span>
					<div>
						<h3 class="font-semibold">{step.title}</h3>
						<p class="mt-0.5 text-sm text-muted-foreground">{step.text}</p>
					</div>
				</li>
			{/each}
		</ol>
	</div>
</section>

<script lang="ts">
	import './layout.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Ossuary: Visits and Tally</title>
	<meta
		name="description"
		content="Two small apps that share records between phones without a server. Demo data only. Open one in your browser or install it on Android."
	/>
</svelte:head>

{@render children()}

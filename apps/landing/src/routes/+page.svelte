<script lang="ts">
	import { onMount } from 'svelte';
	import { Camera, FlaskConical, PackageOpen, ShieldCheck } from '@lucide/svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import AppCard from '#lib/components/AppCard.svelte';
	import HowItWorks from '#lib/components/HowItWorks.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import {
		APK_TALLY,
		APK_VISITS,
		RELEASES_URL,
		isPlaceholder,
		REPO_URL,
		TALLY_URL,
		VISITS_URL
	} from '#lib/links.js';

	// Smart default: on an Android phone the app is the better first choice (the camera works).
	// The first paint is the same for everyone, so the prerendered HTML never differs.
	let android = $state(false);
	onMount(() => {
		android = /Android/i.test(navigator.userAgent);
	});
</script>

<a
	href="#main"
	class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-background"
>
	Skip to the apps
</a>

<div class="relative overflow-hidden">
	<!-- Two soft washes, one per app. Still, and only decoration. -->
	<div
		class="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(40rem_16rem_at_15%_0%,color-mix(in_oklch,var(--visits)_16%,transparent),transparent),radial-gradient(40rem_16rem_at_85%_0%,color-mix(in_oklch,var(--tally)_16%,transparent),transparent)]"
		aria-hidden="true"
	></div>

	<div class="relative mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-10 sm:gap-8 sm:px-6">
		<header class="flex items-center gap-2.5 pt-3 sm:pt-4">
			<Mark class="size-9" />
			<span class="text-lg font-bold tracking-tight">Ossuary</span>
		</header>

		<main id="main" class="flex flex-col gap-6 sm:gap-8">
			<section class="flex flex-col gap-3 sm:gap-4" aria-labelledby="intro-title">
				<Alert.Root class="border-warning bg-warning/10 py-2.5">
					<FlaskConical aria-hidden="true" />
					<Alert.Title class="font-bold">Demo data only</Alert.Title>
					<Alert.Description class="text-foreground">
						Do not enter real patients or real money.
					</Alert.Description>
				</Alert.Root>
				<h1
					id="intro-title"
					class="max-w-3xl text-[2rem] leading-[1.05] font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
				>
					Two small apps that share records without a server.
				</h1>
				<p class="max-w-2xl text-base text-muted-foreground sm:text-lg">
					Phones pass records to each other as sealed messages, so the apps keep working when the
					internet does not.
				</p>
			</section>

			<section aria-label="The two apps" class="flex flex-col gap-3">
				<div class="grid gap-4 md:grid-cols-2">
					<AppCard
						app="visits"
						name="Visits"
						line="A visit log for community health workers."
						webUrl={VISITS_URL}
						apkUrl={APK_VISITS}
						{android}
					/>
					<AppCard
						app="tally"
						name="Tally"
						line="A sales ledger for market traders."
						webUrl={TALLY_URL}
						apkUrl={APK_TALLY}
						{android}
					/>
				</div>
				{#if isPlaceholder(VISITS_URL) || isPlaceholder(TALLY_URL)}
					<p class="flex items-center gap-2 text-sm text-muted-foreground">
						<Badge variant="outline" class="shrink-0">Not final</Badge>
						The web links open the project page until the web addresses are ready.
					</p>
				{/if}
				<div
					class="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-4"
				>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- external URL, not a route -->
					<a
						href={RELEASES_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex min-h-11 items-center gap-2 font-medium text-foreground underline underline-offset-4 hover:text-primary sm:min-h-0"
					>
						<PackageOpen class="size-4" aria-hidden="true" />
						All downloads
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
					<p>
						Debug build. To install a newer one, remove the old one first. Export your records
						first.
					</p>
				</div>
			</section>

			<section
				aria-labelledby="android-title"
				class="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/60 p-5"
			>
				<h2 id="android-title" class="flex items-center gap-2 text-xl font-bold tracking-tight">
					<Camera class="size-5" aria-hidden="true" />
					Why the Android app
				</h2>
				<p class="max-w-2xl text-muted-foreground">
					The camera works inside the app, so pairing needs no browser. Point one phone at the other
					and they join the same circle.
				</p>
			</section>

			<HowItWorks />
		</main>

		<footer class="flex flex-col gap-1 border-t border-border pt-5 text-sm text-muted-foreground">
			<p class="flex items-center gap-2">
				<ShieldCheck class="size-4 shrink-0" aria-hidden="true" />
				No analytics. No cookies. This page makes no requests beyond itself.
			</p>
			<p>
				Built for Kiroween 2026.
				<!-- eslint-disable svelte/no-navigation-without-resolve -- external URL, not a route -->
				<a
					href={REPO_URL}
					class="font-medium text-foreground underline underline-offset-4 hover:text-primary"
				>
					Source on GitHub
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</p>
		</footer>
	</div>
</div>

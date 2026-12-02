<script lang="ts">
	// resolve() cannot type /customers, /sync and /settings until tasks 3.2 and 5.1 add them.
	/* eslint-disable svelte/no-navigation-without-resolve */
	import { page } from '$app/state';
	import { StatusBadge } from '@ossuary/kit';
	import { demoMode } from '#lib/demo-mode.svelte.js';
	import { ossuary } from '#lib/ossuary.js';
	import { cn } from '#lib/utils.js';
	import HomeIcon from '@lucide/svelte/icons/house';
	import UsersIcon from '@lucide/svelte/icons/users';
	import RefreshIcon from '@lucide/svelte/icons/refresh-cw';
	import CircleIcon from '@lucide/svelte/icons/circle-dot';
	import SettingsIcon from '@lucide/svelte/icons/settings';

	const items = [
		{ href: '/', label: 'Today', icon: HomeIcon },
		{ href: '/customers', label: 'Customers', icon: UsersIcon },
		{ href: '/sync', label: 'Sync', icon: RefreshIcon },
		{ href: '/circle', label: 'Circle', icon: CircleIcon },
		{ href: '/settings', label: 'Settings', icon: SettingsIcon }
	];

	const current = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<nav
	aria-label="Main"
	class="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background md:inset-y-0 md:right-auto md:w-44 md:border-t-0 md:border-r"
>
	<ul class="flex md:flex-col md:gap-1 md:p-2">
		{#each items as item (item.href)}
			{@const Icon = item.icon}
			<li class="flex-1 md:flex-none">
				<a
					href={item.href}
					aria-current={current(item.href) ? 'page' : undefined}
					class={cn(
						'flex min-h-14 flex-col items-center justify-center gap-1 text-sm text-muted-foreground md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3',
						current(item.href) && 'font-semibold text-primary md:bg-muted'
					)}
				>
					<Icon class="size-5" aria-hidden="true" />
					{item.label}
				</a>
				{#if item.href === '/sync'}
					{#if !demoMode.on}
						<div class="hidden px-3 pb-1 md:block"><StatusBadge {ossuary} /></div>
					{/if}
				{/if}
			</li>
		{/each}
	</ul>
</nav>

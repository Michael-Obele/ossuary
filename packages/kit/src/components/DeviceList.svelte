<script lang="ts">
  import { untrack } from 'svelte';
  import type { Ossuary } from '../ossuary.svelte';
  import { lastSeenLabel } from '../pair-view';

  interface Props {
    ossuary: Ossuary;
    /** Test hook: the clock used for "5 minutes ago". */
    now?: () => number;
  }
  let { ossuary, now = Date.now }: Props = $props();

  let seen = $state.raw<Record<string, number>>({});
  let failed = $state(false);
  let loaded = $state(false);

  // Re-read when the device list changes or a sync stamps a new time.
  $effect(() => {
    void ossuary.devices;
    void ossuary.lastSyncAt;
    let stale = false;
    void untrack(() =>
      ossuary
        .lastOpTimes()
        .then((t) => {
          if (!stale) {
            seen = t;
            failed = false;
          }
        })
        .catch(() => {
          if (!stale) failed = true;
        })
        .finally(() => {
          if (!stale) loaded = true;
        })
    );
    return () => (stale = true);
  });

  const devices = $derived(ossuary.devices);
</script>

<section aria-labelledby="devices-title" class="space-y-2">
  <h2 id="devices-title" class="text-lg font-semibold">Devices in this circle</h2>
  {#if ossuary.status === 'loading' || !loaded}
    <p role="status" class="text-sm text-muted-foreground">Loading devices.</p>
  {:else if devices.length === 0}
    <p class="text-sm text-muted-foreground">
      No devices yet. Sync with another device to see it here.
    </p>
  {:else}
    <ul class="divide-y divide-border rounded-md border border-border">
      {#each devices as d (d.id)}
        <li class="flex flex-wrap items-baseline justify-between gap-2 p-3">
          <span class="font-medium">
            {d.name}
            {#if d.id === ossuary.deviceId}
              <span class="ml-2 rounded bg-muted px-2 py-0.5 text-xs">This device</span>
            {/if}
          </span>
          <span class="text-sm text-muted-foreground">
            Last change: {lastSeenLabel(seen[d.id], now())}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if failed}
    <p role="alert" class="text-sm">Could not read the latest times. Try again in a moment.</p>
  {/if}
</section>

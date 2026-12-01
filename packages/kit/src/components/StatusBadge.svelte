<script lang="ts">
  import type { Ossuary } from '../ossuary.svelte';
  import { devicesLabel, syncedLabel } from '../messages';

  interface Props {
    ossuary: Ossuary;
    /** Test hook: the clock used for "5 minutes ago". */
    now?: () => number;
  }
  let { ossuary, now = Date.now }: Props = $props();

  let tick = $state(0);
  // Refresh the "5 minutes ago" words without a reload.
  $effect(() => {
    const id = setInterval(() => tick++, 30_000);
    return () => clearInterval(id);
  });

  const text = $derived.by(() => {
    void tick;
    const c = ossuary.circle;
    if (!c) return 'No circle yet';
    return `${c.name} · ${devicesLabel(ossuary.devices.length)} · ${syncedLabel(ossuary.lastSyncAt, now())}`;
  });
</script>

<p
  class="inline-block rounded-md border border-border bg-muted px-2 py-1 text-xs text-muted-foreground"
>
  {text}
</p>

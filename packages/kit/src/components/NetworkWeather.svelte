<script lang="ts">
  import { onMount } from 'svelte';
  import { SimCluster, type Collections, type SimStats } from '@ossuary/core';
  import {
    agreement,
    listRow,
    parseSeed,
    shortCheck,
    tilesFor,
    type DemoRecord,
    type ListRow,
    type Tile
  } from '../network-weather';

  interface Props {
    /** The host app's collections, so both simulated devices check writes the same way. */
    collections: Collections;
    /** The host app's demo generator. Called with a seed and the current time. */
    demo: (seed: number, now: number) => DemoRecord[];
    /** Names shown above each device. */
    names?: [string, string];
  }
  let { collections, demo, names = ['Device A', 'Device B'] }: Props = $props();

  const ZERO: SimStats = { sent: 0, dropped: 0, duplicated: 0, reordered: 0, delivered: 0 };
  const MAX_ROUNDS = 40;
  const ROUND_MS = 200;
  const DEFAULT_SEED = '7';

  let cluster: SimCluster | null = $state.raw(null);
  let seedText = $state(DEFAULT_SEED);
  let chaos = $state({ drop: 0, duplicate: 0, reorder: 0 });
  let cut = $state(false);
  let busy = $state(false);
  let prints = $state<[string, string]>(['', '']);
  let lists = $state<[ListRow[], ListRow[]]>([[], []]);
  let counts = $state<[number, number]>([0, 0]);
  let stats = $state<SimStats>({ ...ZERO });
  let tiles = $state<Tile[]>([]);
  let note = $state('');
  let addCount = 0;
  let reduced = $state(false);

  const status = $derived(agreement(prints[0], prints[1]));
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  async function refresh(): Promise<void> {
    if (!cluster) return;
    prints = [shortCheck(await cluster.digest(0)), shortCheck(await cluster.digest(1))];
    const rows: [ListRow[], ListRow[]] = [[], []];
    for (const i of [0, 1] as const) {
      for (const c of Object.keys(collections)) {
        for (const r of await cluster.records(i, c)) rows[i].push(listRow(c, r.fields));
      }
    }
    lists = rows;
    counts = [rows[0].length, rows[1].length];
  }

  async function reset(): Promise<void> {
    const seed = parseSeed(seedText);
    if (seed === null) {
      note = 'The seed must be a whole number from 0 to 2147483647.';
      return;
    }
    busy = true;
    try {
      const next = await SimCluster.create({ replicas: 2, seed, collections });
      next.net.setChaos({ ...chaos });
      if (cut) next.net.partition([next.device(0)], [next.device(1)]);
      cluster = next;
      stats = { ...ZERO };
      tiles = [];
      lists = [[], []];
      counts = [0, 0];
      addCount = 0;
      note = '';
      await refresh();
    } finally {
      busy = false;
    }
  }

  function applyChaos(): void {
    cluster?.net.setChaos({ ...chaos });
  }

  function toggleCut(): void {
    if (!cluster) return;
    cut = !cut;
    if (cut) cluster.net.partition([cluster.device(0)], [cluster.device(1)]);
    else cluster.net.heal();
  }

  async function addRecord(i: 0 | 1): Promise<void> {
    if (!cluster || busy) return;
    addCount++;
    const [record] = demo(Number(seedText) + addCount, Date.now());
    if (!record) {
      note = 'The demo has no record to add.';
      return;
    }
    busy = true;
    try {
      for (const [field, value] of Object.entries(record.fields)) {
        await cluster.write(i, record.c, record.k, field, value);
      }
      note = `Added a record on ${names[i]}. It reaches the other device when the devices exchange.`;
      await refresh();
    } catch {
      note = 'That record could not be saved. Try another one.';
    } finally {
      busy = false;
    }
  }

  async function run(): Promise<void> {
    if (!cluster || busy) return;
    busy = true;
    note = '';
    try {
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const before = cluster.net.stats;
        await cluster.exchange(0, 1);
        await cluster.exchange(1, 0);
        const after = cluster.net.stats;
        stats = after;
        tiles = tilesFor(before, after);
        await refresh();
        if (status.agree) break;
        if (!reduced) await pause(ROUND_MS);
      }
      note = status.agree
        ? 'Both devices agree.'
        : cut
          ? 'The link is cut. Restore it, then run again.'
          : 'The devices have not agreed yet. Run again.';
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (reduced = query.matches);
    update();
    query.addEventListener('change', update);
    void reset();
    return () => query.removeEventListener('change', update);
  });

  const TILE_CLASS: Record<Tile['kind'], string> = {
    moving: 'border-border bg-foreground',
    lost: 'border-dashed border-border bg-background opacity-30',
    copied: 'border-border bg-foreground',
    swapped: 'border-border bg-foreground -translate-y-1.5'
  };
  const btn =
    'rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50';
</script>

<section class="space-y-4" aria-label="Network weather">
  <div class="grid gap-3 sm:grid-cols-[1fr_3rem_1fr]">
    {#each [0, 1] as i (i)}
      <div class="rounded-md border border-border p-3">
        <h3 class="text-sm font-medium">{names[i]}</h3>
        <p class="text-sm text-muted-foreground">
          Check code: <span class="font-mono">{prints[i] || '…'}</span>
        </p>
        <p class="text-sm">Records: {counts[i]}</p>
        <ul class="mt-2 space-y-1 text-sm">
          {#each lists[i].slice(0, 8) as row, n (n)}
            <li class="truncate">
              <span class="font-mono text-xs text-muted-foreground">{row.collection}</span>
              {row.text}
            </li>
          {/each}
        </ul>
      </div>
      {#if i === 0}
        <!-- Between the panels: a row on narrow screens, a column on wide ones. -->
        <div
          class="flex min-h-10 flex-wrap items-center justify-center gap-1 rounded-md border border-border p-2 sm:flex-col sm:flex-nowrap sm:overflow-y-auto"
          aria-hidden="true"
        >
          {#if !reduced}
            {#each tiles as tile, n (n)}
              <span class="size-3 shrink-0 rounded-sm border {TILE_CLASS[tile.kind]}"></span>
            {/each}
          {/if}
        </div>
      {/if}
    {/each}
  </div>

  <p class="text-sm" role="status" aria-live="polite">
    Last round: sent {stats.sent}, lost {stats.dropped}, sent twice {stats.duplicated}.
  </p>

  <p class="text-sm font-medium" role="status">
    <span aria-hidden="true">{status.icon}</span>
    {status.text}
  </p>

  <div class="grid gap-3 sm:grid-cols-3">
    <label class="space-y-1 text-sm">
      <span>Lost in transit: {chaos.drop}%</span>
      <input
        type="range"
        min="0"
        max="100"
        class="w-full"
        bind:value={chaos.drop}
        oninput={applyChaos}
      />
    </label>
    <label class="space-y-1 text-sm">
      <span>Sent twice: {chaos.duplicate}%</span>
      <input
        type="range"
        min="0"
        max="100"
        class="w-full"
        bind:value={chaos.duplicate}
        oninput={applyChaos}
      />
    </label>
    <label class="space-y-1 text-sm">
      <span>Out of order: {chaos.reorder}%</span>
      <input
        type="range"
        min="0"
        max="100"
        class="w-full"
        bind:value={chaos.reorder}
        oninput={applyChaos}
      />
    </label>
  </div>

  <div class="flex flex-wrap items-end gap-2">
    <button
      type="button"
      class={btn}
      aria-pressed={cut}
      onclick={toggleCut}
      disabled={busy || !cluster}
    >
      {cut ? 'Restore the link' : 'Cut the link'}
    </button>
    <button type="button" class={btn} onclick={() => addRecord(0)} disabled={busy || !cluster}>
      Add a record on A
    </button>
    <button type="button" class={btn} onclick={() => addRecord(1)} disabled={busy || !cluster}>
      Add a record on B
    </button>
    <label class="space-y-1 text-sm">
      <span>Seed</span>
      <input
        class="block w-28 rounded-md border border-border bg-background px-2 py-1 font-mono text-sm"
        bind:value={seedText}
        inputmode="numeric"
      />
    </label>
    <button type="button" class={btn} onclick={reset} disabled={busy}>Reset</button>
    <button
      type="button"
      class="{btn} bg-primary text-primary-foreground"
      onclick={run}
      disabled={busy || !cluster}
    >
      Run
    </button>
  </div>

  {#if note}
    <p class="text-sm" role="status">{note}</p>
  {/if}
</section>

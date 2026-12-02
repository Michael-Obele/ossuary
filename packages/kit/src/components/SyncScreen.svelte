<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { PROFILES, type ProfileName } from '@ossuary/transport';
  import type { Ossuary } from '../ossuary.svelte';
  import { SyncSession } from '../sync-session.svelte';
  import {
    ANSWER_LABEL,
    ASK_LABEL,
    TABS,
    defaultDirection,
    defaultTab,
    matchClaim,
    otherDirection,
    type Imported
  } from '../sync-view';
  import { hasCamera } from '../pair-view';
  import { MAX_FPS, MIN_FPS, clampFps } from '../loop-view';
  import JoinedSteps from './JoinedSteps.svelte';
  import { focusStep } from '../focus-step';
  import SyncSummary from './SyncSummary.svelte';
  import ChunkGrid from './ChunkGrid.svelte';
  import FileExchange from './FileExchange.svelte';
  import QrLoop from './QrLoop.svelte';
  import QrScanner from './QrScanner.svelte';
  import TextExchange from './TextExchange.svelte';

  interface Props {
    ossuary: Ossuary;
    /** True right after this device joined: shows the first steps above the buttons. */
    joined?: boolean;
    /** Quiet success card: no line drawing, no settling. For records that are money. */
    calm?: boolean;
    /** What this device now holds, drawn inside the success card by the app. */
    holds?: Snippet;
  }
  let { ossuary, joined = false, calm = false, holds }: Props = $props();

  const s = new SyncSession(untrack(() => ossuary));
  let records = $state<number | null>(null);
  let tabChosen = false;

  onMount(() => {
    void s.load();
    void ossuary.recordCount().then((n) => (records = n));
    // A device with no camera starts on Text, unless the person already picked a tab.
    void hasCamera().then((cam) => {
      if (!tabChosen && s.state === 'idle') s.tab = defaultTab(cam);
    });
  });

  // Wait for the count so the highlight does not jump after the first paint.
  const first = $derived(
    records === null ? null : defaultDirection({ joined, records, log: s.log, now: ossuary.now() })
  );
  const matched = $derived(
    s.finished !== null &&
      matchClaim({
        done: s.finished.dir,
        clean: s.finished.clean,
        log: s.log,
        now: s.finished.at,
        devices: ossuary.devices.length
      })
  );
  const secondPass = $derived.by(() => {
    const f = s.finished;
    const before = f ? s.log[otherDirection(f.dir)] : undefined;
    return !!f && !!before && f.at >= before.at && f.at - before.at <= 60 * 60 * 1000;
  });
  const names = $derived.by(() => {
    const mine = ossuary.deviceName || 'This device';
    const f = s.finished;
    const all = ossuary.devices;
    // A response does not say who sent it, so the other name is known only for a pair.
    const other = f?.peer
      ? all.find((d) => d.id === f.peer)?.name
      : all.length === 2
        ? all.find((d) => d.id !== ossuary.deviceId)?.name
        : undefined;
    return { mine, other: other || 'Another device' };
  });

  const SIZES: { id: ProfileName; label: string }[] = [
    { id: 'qr-small', label: 'Small codes (older phones)' },
    { id: 'qr', label: 'Normal codes' },
    { id: 'qr-large', label: 'Large codes (sharp screens)' }
  ];

  const scanning = $derived(s.state === 'scanningRequest' || s.state === 'scanningResponse');
  const heading = $derived(
    {
      idle: 'Share records',
      showingRequest: ASK_LABEL,
      scanningRequest: ANSWER_LABEL,
      showingResponse: 'Send your answer',
      scanningResponse: 'Get the answer',
      done: matched ? 'Both devices match' : 'This direction is done',
      failed: 'That did not work'
    }[s.state]
  );
  const speed = $derived(clampFps(s.fps ?? PROFILES[s.profile].fps ?? 8, 8));
  const circleName = $derived(ossuary.circle?.name ?? '');

  const btn =
    'rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const primary = `${btn} bg-primary text-primary-foreground`;
  const plain = `${btn} border border-border`;
</script>

<section class="space-y-4" aria-labelledby="sync-title">
  {#key s.state + (s.finished ? '-finished' : '')}
    <h2 id="sync-title" class="text-lg font-semibold" use:focusStep>{heading}</h2>
  {/key}

  {#if ossuary.status === 'loading'}
    <p role="status" class="text-sm text-muted-foreground">Loading.</p>
  {:else if ossuary.status === 'no-circle'}
    <p class="text-sm">This device is not in a circle yet. Start or join one first.</p>
  {:else if s.state === 'idle'}
    {#if joined}<JoinedSteps {circleName} />{/if}
    <p class="text-sm">
      Pick a direction. Do one on this device and the other on the device beside it, then switch.
    </p>
    <div class="flex flex-wrap gap-2">
      <button type="button" class={first === 'get' ? primary : plain} onclick={() => s.ask()}>
        {ASK_LABEL}
      </button>
      <button type="button" class={first === 'send' ? primary : plain} onclick={() => s.answer()}>
        {ANSWER_LABEL}
      </button>
    </div>
  {:else if s.state === 'failed'}
    <p role="alert" class="text-sm">{s.failure}</p>
    <button type="button" class={primary} onclick={() => s.reset()}>Start over</button>
  {:else if s.state === 'done' && s.finished}
    <SyncSummary
      report={s.result}
      direction={s.finished.dir}
      thisName={names.mine}
      otherName={names.other}
      {matched}
      {secondPass}
      {calm}
      {holds}
      nameOf={(id) => ossuary.devices.find((d) => d.id === id)?.name}
      onreverse={() => (s.finished?.dir === 'get' ? s.answer() : s.ask())}
      onback={() => s.reset()}
    />
  {:else}
    <div class="grid grid-cols-3 gap-2" role="group" aria-label="How to carry the data">
      {#each TABS as t (t.id)}
        <div class="flex flex-col gap-1">
          <button
            type="button"
            class="{plain} min-h-11 aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:font-medium"
            aria-pressed={s.tab === t.id}
            aria-describedby="tab-hint-{t.id}"
            onclick={() => {
              tabChosen = true;
              void s.setTab(t.id);
            }}
          >
            {t.label}
          </button>
          <p id="tab-hint-{t.id}" class="text-xs text-muted-foreground">{t.hint}</p>
        </div>
      {/each}
    </div>

    {#if s.state === 'showingRequest'}
      <p class="text-sm">Show this to the other device. Then bring in its answer.</p>
    {:else if s.state === 'scanningRequest'}
      <p class="text-sm">Bring in the request from the device that is asking.</p>
    {:else if s.state === 'showingResponse'}
      <p class="text-sm">Show this to the device that asked.</p>
    {:else}
      <p class="text-sm">Bring in every part of the answer.</p>
    {/if}

    {#if s.tab === 'camera' && (s.state === 'showingResponse' || s.state === 'showingRequest')}
      <details class="rounded-md border border-border">
        <summary
          class="flex min-h-11 cursor-pointer items-center px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          More options
        </summary>
        <div class="space-y-3 px-3 pb-3">
          {#if s.state === 'showingResponse'}
            <label class="flex items-center gap-2 text-sm">
              Code size
              <select
                class="min-h-11 rounded-md border border-border bg-background p-1"
                value={s.profile}
                onchange={(e) => s.setProfile(e.currentTarget.value as ProfileName)}
              >
                {#each SIZES as size (size.id)}
                  <option value={size.id}>{size.label}</option>
                {/each}
              </select>
            </label>
          {/if}
          <label class="flex flex-wrap items-center gap-2 text-sm">
            Speed
            <input
              type="range"
              min={MIN_FPS}
              max={MAX_FPS}
              value={speed}
              oninput={(e) => (s.fps = Number(e.currentTarget.value))}
            />
            <span>{speed} per second</span>
          </label>
        </div>
      </details>
    {/if}

    {#if s.tab === 'camera'}
      {#if scanning}
        <QrScanner onread={(t: string) => s.readFrame(t)} />
      {:else if s.chunks.length > 0}
        <QrLoop chunks={s.chunks} profile={s.profile} fps={s.fps} />
      {/if}
    {:else if s.tab === 'file'}
      <FileExchange
        chunks={scanning ? [] : s.chunks}
        kind={s.state === 'showingRequest' ? 'request' : 'response'}
        {circleName}
        canImport={scanning}
        onimport={(r: Imported) => s.readImported(r)}
      />
    {:else}
      <TextExchange
        chunks={scanning ? [] : s.chunks}
        canImport={scanning}
        onimport={(r: Imported) => s.readImported(r)}
      />
    {/if}

    {#if s.state === 'scanningResponse' && s.total > 0}
      <ChunkGrid total={s.total} has={(i: number) => s.got.includes(i)} seen={s.got.length} />
    {/if}

    <p role="status" aria-live="polite" class="text-sm">{s.notice}</p>

    <div class="flex flex-wrap gap-2">
      {#if s.state === 'showingRequest'}
        <button type="button" class={primary} onclick={() => s.scanAnswer()}>
          {s.tab === 'camera' ? 'Scan the answer' : 'Bring in the answer'}
        </button>
      {:else if s.state === 'showingResponse'}
        <button type="button" class={primary} onclick={() => void s.finish()}>
          I am done sending
        </button>
      {/if}
      <button type="button" class={plain} onclick={() => s.reset()}>Cancel</button>
    </div>
  {/if}
</section>

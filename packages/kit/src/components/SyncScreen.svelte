<script lang="ts">
  import { untrack } from 'svelte';
  import type { ProfileName } from '@ossuary/transport';
  import type { Ossuary } from '../ossuary.svelte';
  import { SyncSession } from '../sync-session.svelte';
  import { ANSWER_LABEL, ASK_LABEL, TABS, type Imported } from '../sync-view';
  import { FINISHED_SENDING } from '../messages';
  import JoinedSteps from './JoinedSteps.svelte';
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
  }
  let { ossuary, joined = false }: Props = $props();

  const s = new SyncSession(untrack(() => ossuary));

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
      done: 'All done',
      failed: 'That did not work'
    }[s.state]
  );
  const circleName = $derived(ossuary.circle?.name ?? '');

  const btn =
    'rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const primary = `${btn} bg-primary text-primary-foreground`;
  const plain = `${btn} border border-border`;
</script>

<section class="space-y-4" aria-labelledby="sync-title">
  <h2 id="sync-title" class="text-lg font-semibold">{heading}</h2>

  {#if ossuary.status === 'loading'}
    <p role="status" class="text-sm text-muted-foreground">Loading.</p>
  {:else if ossuary.status === 'no-circle'}
    <p class="text-sm">This device is not in a circle yet. Start or join one first.</p>
  {:else if s.state === 'idle'}
    {#if joined}<JoinedSteps {circleName} />{/if}
    <p class="text-sm">Bring two devices up to date. One asks, the other answers.</p>
    <div class="flex flex-wrap gap-2">
      <button type="button" class={primary} onclick={() => s.ask()}>{ASK_LABEL}</button>
      <button type="button" class={plain} onclick={() => s.answer()}>{ANSWER_LABEL}</button>
    </div>
  {:else if s.state === 'failed'}
    <p role="alert" class="text-sm">{s.failure}</p>
    <button type="button" class={primary} onclick={() => s.reset()}>Start over</button>
  {:else if s.state === 'done'}
    {#if s.result}
      <SyncSummary
        report={s.result}
        nameOf={(id) => ossuary.devices.find((d) => d.id === id)?.name}
        onreverse={() => s.answer()}
        onback={() => s.reset()}
      />
    {:else}
      <p role="status" class="text-sm">{FINISHED_SENDING}</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class={primary} onclick={() => s.ask()}>
          Do the other direction
        </button>
        <button type="button" class={plain} onclick={() => s.reset()}>Back to start</button>
      </div>
    {/if}
  {:else}
    <div class="flex gap-2" role="group" aria-label="How to carry the data">
      {#each TABS as t (t.id)}
        <button
          type="button"
          class={plain}
          aria-pressed={s.tab === t.id}
          onclick={() => s.setTab(t.id)}
        >
          {t.label}
        </button>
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

    {#if s.state === 'showingResponse' && s.tab === 'camera'}
      <label class="flex items-center gap-2 text-sm">
        Code size
        <select
          class="rounded-md border border-border bg-background p-1"
          value={s.profile}
          onchange={(e) => s.setProfile(e.currentTarget.value as ProfileName)}
        >
          {#each SIZES as size (size.id)}
            <option value={size.id}>{size.label}</option>
          {/each}
        </select>
      </label>
    {/if}

    {#if s.tab === 'camera'}
      {#if scanning}
        <QrScanner onread={(t: string) => s.readFrame(t)} />
      {:else if s.chunks.length > 0}
        <QrLoop chunks={s.chunks} profile={s.profile} bind:fps={s.fps} />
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
        <button type="button" class={primary} onclick={() => s.finish()}>I am done sending</button>
      {/if}
      <button type="button" class={plain} onclick={() => s.reset()}>Cancel</button>
    </div>
  {/if}
</section>

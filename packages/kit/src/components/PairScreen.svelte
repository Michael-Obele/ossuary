<script lang="ts">
  import { pairingLink } from '@ossuary/core';
  import { renderQr } from '@ossuary/transport';
  import type { Ossuary } from '../ossuary.svelte';
  import { matrixPath, viewSize } from '../loop-view';
  import { FACE_TO_FACE, NATIVE_CODE_NOTE, leaveAllowed, pairErrorText } from '../pair-view';
  import { bareFragment, isNative } from '../native';
  import QrScanner from './QrScanner.svelte';
  import JoinHandler from './JoinHandler.svelte';
  import DeviceList from './DeviceList.svelte';

  interface Props {
    ossuary: Ossuary;
    /** Where the app lives, for the pairing link. Defaults to this page's origin. */
    origin?: string;
    onchange?: () => void;
  }
  let { ossuary, origin = globalThis.location?.origin ?? '', onchange }: Props = $props();

  let circleName = $state('');
  let deviceName = $state('');
  let createError = $state('');
  let busy = $state(false);
  let mode = $state<'start' | 'join'>('start');
  let scanned = $state('');
  let typed = $state('');
  let leaving = $state(false);

  // A native origin cannot be opened by another phone's camera, so the app shows the bare fragment.
  const native = isNative();
  const link = $derived.by(() => {
    if (!ossuary.circle) return '';
    const full = pairingLink(ossuary.circle, origin);
    return native ? bareFragment(full) : full;
  });
  const drawn = $derived.by(() => {
    if (!link) return null;
    try {
      const qr = renderQr(link, 'M');
      return { d: matrixPath(qr.matrix), side: viewSize(qr.size) };
    } catch {
      return null;
    }
  });
  const canLeave = $derived(leaveAllowed(typed, ossuary.circle?.name ?? ''));

  async function create(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    createError = '';
    const r = await ossuary.create(circleName.trim(), deviceName.trim());
    busy = false;
    if (r.ok) onchange?.();
    else createError = pairErrorText(r.error);
  }

  async function leave(e: SubmitEvent) {
    e.preventDefault();
    if (!canLeave) return;
    leaving = true;
    const ok = await ossuary.leave(typed);
    leaving = false;
    if (ok) {
      typed = '';
      onchange?.();
    }
  }

  const btn =
    'rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const field = 'w-full rounded-md border border-border bg-background p-2';
</script>

<div class="space-y-6">
  {#if ossuary.status === 'loading'}
    <p role="status" class="text-sm text-muted-foreground">Loading.</p>
  {:else if ossuary.status === 'no-circle'}
    <p class="rounded-md border border-border p-3 text-sm">{FACE_TO_FACE}</p>
    <div class="flex gap-2" role="group" aria-label="Start or join">
      <button
        type="button"
        class="{btn} border border-border"
        aria-pressed={mode === 'start'}
        onclick={() => (mode = 'start')}
      >
        Start a circle
      </button>
      <button
        type="button"
        class="{btn} border border-border"
        aria-pressed={mode === 'join'}
        onclick={() => (mode = 'join')}
      >
        Join a circle
      </button>
    </div>
    {#if mode === 'start'}
      <form class="space-y-2" onsubmit={create}>
        <label class="block text-sm font-medium" for="circle-name">Name of the circle</label>
        <input
          id="circle-name"
          class={field}
          bind:value={circleName}
          maxlength="24"
          autocomplete="off"
          required
        />
        <label class="block text-sm font-medium" for="device-name">Name for this device</label>
        <input
          id="device-name"
          class={field}
          bind:value={deviceName}
          maxlength="24"
          autocomplete="off"
          required
        />
        {#if createError}<p role="alert" class="text-sm">{createError}</p>{/if}
        <button
          type="submit"
          disabled={busy || circleName.trim() === '' || deviceName.trim() === ''}
          class="{btn} bg-primary text-primary-foreground disabled:opacity-50"
        >
          {busy ? 'Starting.' : 'Start this circle'}
        </button>
      </form>
    {:else if scanned}
      <JoinHandler {ossuary} link={scanned} onjoined={onchange} />
      <button type="button" class="{btn} border border-border" onclick={() => (scanned = '')}>
        Scan or paste a different link
      </button>
    {:else}
      <p class="text-sm">Scan the pairing code on the other device, or paste its link.</p>
      <QrScanner
        onread={(t: string) => {
          scanned = t;
        }}
      />
    {/if}
  {:else}
    <section class="space-y-3" aria-labelledby="pair-title">
      <h2 id="pair-title" class="text-lg font-semibold">{ossuary.circle?.name}</h2>
      <p class="text-sm">Let another device scan this code to join.</p>
      {#if drawn}
        <svg
          role="img"
          aria-label="Pairing code for {ossuary.circle?.name}"
          viewBox={`0 0 ${drawn.side} ${drawn.side}`}
          shape-rendering="crispEdges"
          class="aspect-square h-auto w-full max-w-xs bg-white"
        >
          <rect width={drawn.side} height={drawn.side} fill="#fff" />
          <path d={drawn.d} fill="#000" />
        </svg>
      {:else}
        <p role="alert" class="text-sm">
          The code could not be drawn. Share the link below instead.
        </p>
      {/if}
      <p class="text-sm">{FACE_TO_FACE}</p>
      {#if native}<p class="text-sm">{NATIVE_CODE_NOTE}</p>{/if}
      <label class="block text-sm font-medium" for="pair-link">Join link</label>
      <input id="pair-link" class="{field} font-mono text-sm" readonly value={link} />
    </section>

    <DeviceList {ossuary} />

    <form class="space-y-2 rounded-md border border-border p-3" onsubmit={leave}>
      <h3 class="font-semibold">Leave circle</h3>
      <p class="text-sm">
        This deletes every record on this device. Other devices keep their copy. To confirm, type
        the circle name: <strong>{ossuary.circle?.name}</strong>
      </p>
      <label class="block text-sm font-medium" for="leave-confirm">Circle name</label>
      <input id="leave-confirm" class={field} bind:value={typed} autocomplete="off" />
      <button
        type="submit"
        disabled={!canLeave || leaving}
        class="{btn} border border-border disabled:opacity-50"
      >
        {leaving ? 'Leaving.' : 'Leave circle'}
      </button>
    </form>
  {/if}
</div>

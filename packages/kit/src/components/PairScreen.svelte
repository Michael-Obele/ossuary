<script lang="ts">
  import { untrack } from 'svelte';
  import { pairingLink } from '@ossuary/core';
  import type { Ossuary } from '../ossuary.svelte';
  import { defaultDeviceName, leaveAllowed, pairErrorText, startBlockReason } from '../pair-view';
  import { bareFragment, isNative } from '../native';
  import AddDevice from './AddDevice.svelte';
  import JoinCircle from './JoinCircle.svelte';
  import DeviceList from './DeviceList.svelte';
  import NameField from './NameField.svelte';
  import { focusStep } from '../focus-step';

  interface Props {
    ossuary: Ossuary;
    /** Where the app lives, for the pairing link. Defaults to this page's origin. */
    origin?: string;
    /** The circle name the start form opens with. Each app picks its own. */
    defaultCircleName?: string;
    /** Called when this device started or left a circle. */
    onchange?: () => void;
    /** Called when this device joined a circle. Defaults to `onchange`. */
    onjoined?: () => void;
  }
  let {
    ossuary,
    origin = globalThis.location?.origin ?? '',
    defaultCircleName = 'My circle',
    onchange,
    onjoined
  }: Props = $props();

  // A native origin cannot be opened by another phone's camera, so the app shows the bare fragment.
  const native = isNative();

  // The default is only the starting text, so a later change of the prop does not overwrite typing.
  let circleName = $state(untrack(() => defaultCircleName));
  let deviceName = $state(defaultDeviceName(undefined, native));
  let createError = $state('');
  let busy = $state(false);
  let mode = $state<'start' | 'join'>('start');
  let stage = $state<'overview' | 'add'>('overview');
  let justStarted = $state(false);
  let typed = $state('');
  let leaving = $state(false);

  const link = $derived.by(() => {
    if (!ossuary.circle) return '';
    const full = pairingLink(ossuary.circle, origin);
    return native ? bareFragment(full) : full;
  });
  const reason = $derived(startBlockReason(circleName, deviceName));
  const canLeave = $derived(leaveAllowed(typed, ossuary.circle?.name ?? ''));

  async function create(e: SubmitEvent) {
    e.preventDefault();
    if (busy || reason) return;
    busy = true;
    createError = '';
    const r = await ossuary.create(circleName.trim(), deviceName.trim());
    busy = false;
    if (r.ok) {
      justStarted = true;
      stage = 'overview';
      onchange?.();
    } else createError = pairErrorText(r.error);
  }

  async function leave(e: SubmitEvent) {
    e.preventDefault();
    if (!canLeave) return;
    leaving = true;
    const ok = await ossuary.leave(typed);
    leaving = false;
    if (ok) {
      typed = '';
      justStarted = false;
      stage = 'overview';
      onchange?.();
    }
  }

  const btn =
    'min-h-11 rounded-md px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const field =
    'min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<div class="space-y-6">
  {#if ossuary.status === 'loading'}
    <p role="status" class="text-sm text-muted-foreground">Loading.</p>
  {:else if ossuary.status === 'no-circle'}
    <div class="grid gap-2 sm:grid-cols-2" role="group" aria-label="Start or join">
      <button
        type="button"
        class="{btn} flex flex-col items-start gap-1 border border-border text-left aria-pressed:border-primary aria-pressed:bg-secondary"
        aria-pressed={mode === 'start'}
        aria-describedby="start-help"
        onclick={() => (mode = 'start')}
      >
        <span class="font-medium">Start a circle</span>
        <span id="start-help" class="text-muted-foreground">For the first device.</span>
      </button>
      <button
        type="button"
        class="{btn} flex flex-col items-start gap-1 border border-border text-left aria-pressed:border-primary aria-pressed:bg-secondary"
        aria-pressed={mode === 'join'}
        aria-describedby="join-help"
        onclick={() => (mode = 'join')}
      >
        <span class="font-medium">Join a circle</span>
        <span id="join-help" class="text-muted-foreground">
          For a device that is not the first.
        </span>
      </button>
    </div>
    {#if mode === 'start'}
      <h2 id="start-title" class="text-lg font-semibold" use:focusStep>Start a circle</h2>
      <form class="space-y-4" onsubmit={create}>
        <p class="text-sm text-muted-foreground">
          A circle is the group of your devices that share records. Name it, then add the other
          devices.
        </p>
        <NameField id="circle-name" label="Name of the circle" bind:value={circleName} />
        <NameField id="device-name" label="Name for this device" bind:value={deviceName} />
        {#if createError}<p role="alert" class="text-sm">{createError}</p>{/if}
        {#if reason}<p id="start-reason" class="text-sm text-muted-foreground">{reason}</p>{/if}
        <button
          type="submit"
          disabled={busy || reason !== ''}
          aria-describedby={reason ? 'start-reason' : undefined}
          class="{btn} bg-primary text-primary-foreground disabled:opacity-50"
        >
          {busy ? 'Starting.' : 'Start this circle'}
        </button>
      </form>
    {:else}
      <JoinCircle {ossuary} onjoined={onjoined ?? onchange} />
    {/if}
  {:else if stage === 'add' && ossuary.circle}
    <AddDevice
      circle={ossuary.circle}
      {link}
      {native}
      onback={() => {
        stage = 'overview';
        justStarted = false;
      }}
    />
  {:else}
    <section class="space-y-4" aria-labelledby="pair-title">
      <h2 id="pair-title" class="text-lg font-semibold" use:focusStep>{ossuary.circle?.name}</h2>
      {#if justStarted}
        <div role="status" class="flex gap-3 rounded-lg border border-primary bg-secondary p-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            class="mt-0.5 size-6 shrink-0 text-primary"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" />
          </svg>
          <div class="space-y-1">
            <p class="font-medium">Your circle is ready.</p>
            <p class="text-sm">
              This device is the first one in it. Add a second device so they can share records.
            </p>
          </div>
        </div>
      {/if}
      <button
        type="button"
        class="{btn} bg-primary text-primary-foreground"
        onclick={() => (stage = 'add')}
      >
        Add another device
      </button>
    </section>

    <DeviceList {ossuary} />

    <details class="rounded-lg border border-border">
      <summary
        class="flex min-h-11 cursor-pointer items-center px-4 py-2 font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Danger zone
      </summary>
      <form class="space-y-2 px-4 pb-4" onsubmit={leave}>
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
    </details>
  {/if}
</div>

<script lang="ts">
  import { pairingLink, type Circle } from '@ossuary/core';
  import type { Ossuary } from '../ossuary.svelte';
  import { defaultDeviceName, nameCount, pairErrorText, readJoinText } from '../pair-view';
  import { isNative } from '../native';
  import NameField from './NameField.svelte';

  interface Props {
    ossuary: Ossuary;
    /** A link, a `v1.` text, a typed code or a message holding one. Read from a page address or a scan. */
    link?: string;
    /** A circle already read from a typed code. Used instead of `link` when given. */
    circle?: Circle;
    /** Called after the device joined. */
    onjoined?: () => void;
  }
  let { ossuary, link = '', circle, onjoined }: Props = $props();

  let deviceName = $state(defaultDeviceName(undefined, isNative()));
  let busy = $state(false);
  let error = $state('');

  const read = $derived(circle ? { ok: true as const, circle } : readJoinText(link));
  const already = $derived(ossuary.status === 'ready');
  const over = $derived(nameCount(deviceName).over > 0);
  const reason = $derived(
    deviceName.trim() === ''
      ? 'Type a name for this device to join.'
      : over
        ? `Shorten the device name by ${nameCount(deviceName).over} to join.`
        : ''
  );

  async function confirm(e: SubmitEvent) {
    e.preventDefault();
    if (busy || !read.ok || reason) return;
    busy = true;
    error = '';
    const r = await ossuary.join(pairingLink(read.circle, ''), deviceName.trim());
    busy = false;
    if (r.ok) onjoined?.();
    else error = pairErrorText(r.error);
  }
</script>

<section class="space-y-3" aria-labelledby="join-title">
  <h2 id="join-title" class="text-lg font-semibold">Join a circle</h2>
  {#if ossuary.status === 'loading'}
    <p role="status" class="text-sm text-muted-foreground">Loading.</p>
  {:else if already}
    <p role="status">
      This device is already in the circle "{ossuary.circle?.name}". You can only be in one circle.
      To join another, leave this one first on the circle page.
    </p>
  {:else if !read.ok}
    <p role="alert">{read.error.text}</p>
  {:else}
    <p>You are joining <strong>{read.circle.name}</strong>.</p>
    <p class="text-sm text-muted-foreground">
      Everyone in a circle can read and change its records. Join only a circle you were invited to.
    </p>
    <form class="space-y-3" onsubmit={confirm}>
      <NameField id="join-device" label="Name for this device" bind:value={deviceName} />
      {#if error}<p role="alert" class="text-sm">{error}</p>{/if}
      {#if reason}<p id="join-reason" class="text-sm text-muted-foreground">{reason}</p>{/if}
      <button
        type="submit"
        disabled={busy || reason !== ''}
        aria-describedby={reason ? 'join-reason' : undefined}
        class="min-h-11 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {busy ? 'Joining.' : 'Join this circle'}
      </button>
    </form>
  {/if}
</section>

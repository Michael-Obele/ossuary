<script lang="ts">
  import { parsePairingLink } from '@ossuary/core';
  import type { Ossuary } from '../ossuary.svelte';
  import { FACE_TO_FACE, pairErrorText } from '../pair-view';

  interface Props {
    ossuary: Ossuary;
    /** The link, or the `#v1...` fragment, from the page address or a scan. */
    link: string;
    /** Called after the device joined. */
    onjoined?: () => void;
  }
  let { ossuary, link, onjoined }: Props = $props();

  let deviceName = $state('');
  let busy = $state(false);
  let error = $state('');

  const parsed = $derived(parsePairingLink(link));
  const already = $derived(ossuary.status === 'ready');

  async function confirm(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    error = '';
    const r = await ossuary.join(link, deviceName.trim());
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
  {:else if !parsed.ok}
    <p role="alert">{pairErrorText(parsed.error)}</p>
  {:else}
    <p>You are joining <strong>{parsed.circle.name}</strong>.</p>
    <p class="text-sm text-muted-foreground">{FACE_TO_FACE}</p>
    <form class="space-y-2" onsubmit={confirm}>
      <label class="block text-sm font-medium" for="join-device">Name for this device</label>
      <input
        id="join-device"
        class="w-full rounded-md border border-border bg-background p-2"
        bind:value={deviceName}
        maxlength="24"
        autocomplete="off"
        required
      />
      {#if error}<p role="alert" class="text-sm">{error}</p>{/if}
      <button
        type="submit"
        disabled={busy || deviceName.trim() === ''}
        class="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {busy ? 'Joining.' : 'Join this circle'}
      </button>
    </form>
  {/if}
</section>

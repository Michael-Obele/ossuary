<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import {
    Scanner,
    fallbacksVisible,
    scanImageFile,
    type ScanEnv,
    type ScanError,
    type ScanStatus
  } from '../scanner';

  interface Props {
    /** Called with the text of each new code, pasted text or code found in a picked image. */
    onread: (text: string) => void;
    /** Set false to stop the camera, for example when the scan is finished. */
    active?: boolean;
    /** Test hook: replaces the browser's camera and detector. */
    env?: ScanEnv;
  }
  let { onread, active = true, env }: Props = $props();

  let video = $state<HTMLVideoElement>();
  let status = $state<ScanStatus>('idle');
  let error = $state<ScanError | null>(null);
  let facing = $state<'environment' | 'user'>('environment');
  let pasted = $state('');
  let fileNote = $state('');

  const scanner = new Scanner({
    env: untrack(() => env),
    onRead: (t) => onread(t),
    onStatus: (s, e) => {
      status = s;
      error = e;
    }
  });

  const reasons: Record<ScanError, string> = {
    denied:
      'The camera is blocked. Allow it in the browser settings, or use one of the options below.',
    'no-camera': 'No camera was found. Use one of the options below.',
    'insecure-context': 'The camera only works on a secure page. Use one of the options below.',
    unsupported: 'This browser cannot read codes from the camera. Use one of the options below.',
    'camera-failed': 'The camera did not start. Try again, or use one of the options below.'
  };

  $effect(() => {
    if (!video) return;
    if (active) void untrack(() => scanner.start(video!));
    else scanner.stop();
    return () => scanner.stop();
  });
  onDestroy(() => scanner.stop());

  async function flip() {
    if (video) {
      await scanner.toggleFacing(video);
      facing = scanner.facing;
    }
  }

  function usePasted(e: SubmitEvent) {
    e.preventDefault();
    const text = pasted.trim();
    if (!text) return;
    onread(text);
    pasted = '';
  }

  async function pickFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    const codes = await scanImageFile(
      file,
      untrack(() => env)
    );
    fileNote = codes.length ? '' : 'No code found in that picture. Try a sharper one.';
    for (const c of codes) onread(c);
  }

  const showFallbacks = $derived(fallbacksVisible(status));
</script>

<section class="space-y-3" aria-label="Scan a code">
  <div
    class="relative aspect-square w-full max-w-sm overflow-hidden rounded-lg border border-border bg-muted"
    hidden={status === 'error'}
  >
    <video bind:this={video} class="size-full object-cover" playsinline muted></video>
  </div>

  <p role="status" aria-live="polite" class="text-sm text-muted-foreground">
    {#if error}
      {reasons[error]}
    {:else if status === 'starting'}
      Starting the camera.
    {:else if status === 'scanning'}
      Point the camera at the code and hold still.
    {/if}
  </p>

  {#if status === 'scanning'}
    <button
      type="button"
      class="rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      onclick={flip}
    >
      {facing === 'environment' ? 'Use the front camera' : 'Use the back camera'}
    </button>
  {/if}
  {#if error === 'camera-failed' || error === 'denied'}
    <button
      type="button"
      class="rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      onclick={() => video && scanner.start(video)}
    >
      Try the camera again
    </button>
  {/if}

  {#if showFallbacks}
    <div class="space-y-3" data-testid="scan-fallbacks">
      <form class="space-y-2" onsubmit={usePasted}>
        <label class="block text-sm font-medium" for="scan-paste">Paste the code text</label>
        <textarea
          id="scan-paste"
          class="min-h-20 w-full rounded-md border border-border bg-background p-2 font-mono text-sm"
          bind:value={pasted}
          spellcheck="false"
          autocomplete="off"></textarea>
        <button
          type="submit"
          class="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Use this text
        </button>
      </form>
      <div class="space-y-1">
        <label class="block text-sm font-medium" for="scan-file">
          Or pick a picture of the code
        </label>
        <input id="scan-file" type="file" accept="image/*" onchange={pickFile} class="text-sm" />
        {#if fileNote}<p role="status" class="text-sm text-muted-foreground">{fileNote}</p>{/if}
      </div>
    </div>
  {/if}
</section>

<script lang="ts">
  import { untrack } from 'svelte';
  import {
    PROFILES,
    QrLoop as Frames,
    frameText,
    renderQr,
    type ProfileName
  } from '@ossuary/transport';
  import {
    BRIGHTNESS_HINT,
    MAX_FPS,
    MIN_FPS,
    clampFps,
    matrixPath,
    partLabel,
    prefersReducedMotion,
    viewSize
  } from '../loop-view';

  interface Props {
    /** Sealed chunks, in order. The loop repeats them forever. */
    chunks: readonly Uint8Array[];
    profile?: ProfileName;
    /** Frames per second. Defaults to the profile's speed. */
    fps?: number;
  }
  let { chunks, profile = 'qr', fps = $bindable() }: Props = $props();

  const prof = $derived(PROFILES[profile]);
  const speed = $derived(clampFps(fps ?? prof.fps ?? 8, 8));
  const frames = new Frames();
  let index = $state(-1);
  let current = $state<Uint8Array | undefined>();
  // Under reduced motion the loop waits for the user to press Play.
  let playing = $state(!untrack(() => prefersReducedMotion()));

  function step() {
    const chunk = frames.next();
    index = chunk ? frames.index : -1;
    current = chunk;
  }
  $effect(() => {
    frames.reset(chunks);
    untrack(step);
  });
  $effect(() => {
    if (!playing || chunks.length < 2) return;
    const id = setInterval(step, 1000 / speed);
    return () => clearInterval(id);
  });

  const drawn = $derived.by(() => {
    if (!current) return null;
    try {
      const qr = renderQr(frameText(current), prof.ecc ?? 'M');
      return { d: matrixPath(qr.matrix), side: viewSize(qr.size) };
    } catch {
      return 'too-big' as const;
    }
  });
  const label = $derived(partLabel(index, frames.total));
  const total = $derived(chunks.length);
</script>

<div class="space-y-2">
  {#if drawn === 'too-big'}
    <p role="alert" class="text-sm">This part is too big for a code. Pick a smaller size.</p>
  {:else if drawn}
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${drawn.side} ${drawn.side}`}
      shape-rendering="crispEdges"
      class="aspect-square h-auto w-full bg-white"
      style="max-width: min(100%, 90vmin)"
    >
      <rect width={drawn.side} height={drawn.side} fill="#fff" />
      <path d={drawn.d} fill="#000" />
    </svg>
  {/if}
  <div class="space-y-1 text-sm">
    <p aria-live="polite">{label}</p>
    <p class="text-muted-foreground">{BRIGHTNESS_HINT}</p>
  </div>
  {#if total > 1}
    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        class="rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onclick={() => (playing = !playing)}
      >
        {playing ? 'Pause' : 'Play'}
      </button>
      {#if !playing}
        <button
          type="button"
          class="rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onclick={step}
        >
          Next part
        </button>
      {/if}
      <label class="flex items-center gap-2 text-sm">
        Speed
        <input
          type="range"
          min={MIN_FPS}
          max={MAX_FPS}
          value={speed}
          oninput={(e) => (fps = Number(e.currentTarget.value))}
        />
        <span>{speed} per second</span>
      </label>
    </div>
  {/if}
</div>

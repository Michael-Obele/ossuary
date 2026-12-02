<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ApplyReport } from '@ossuary/core';
  import { FINISHED_SENDING, summarize } from '../messages';
  import { MATCH_LINE, OTHER_DIRECTION, directionLine, type Direction } from '../sync-view';

  interface Props {
    /** What this device took in. Null when this device only sent. */
    report: ApplyReport | null;
    direction: Direction;
    thisName: string;
    otherName: string;
    /** True only when both directions are done and nothing was left out. */
    matched: boolean;
    /** True when the other direction already finished lately, so no further step is offered. */
    secondPass?: boolean;
    /** Quiet mode: no line drawing and no settling. For records that are money. */
    calm?: boolean;
    /** Turns a device id into its name. */
    nameOf?: (id: string) => string | undefined;
    onreverse?: () => void;
    onback?: () => void;
    /** What this device now holds, drawn under the lines by the app. */
    holds?: Snippet;
  }
  let {
    report,
    direction,
    thisName,
    otherName,
    matched,
    secondPass = false,
    calm = false,
    nameOf,
    onreverse,
    onback,
    holds
  }: Props = $props();

  const text = $derived(report ? summarize(report, nameOf) : null);
  const showMatch = $derived(matched && (text?.problems.length ?? 0) === 0);
  // One more step is offered only after the first direction. After the second, the job is done.
  const next = $derived(!secondPass && !showMatch && onreverse !== undefined);

  const btn =
    'min-h-11 rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<div class="space-y-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
  <div class="flex items-center gap-2" role="group" aria-label="Who the records moved between">
    <div class="min-w-0 flex-1 rounded-lg border border-primary bg-secondary px-3 py-2">
      <p class="text-xs text-muted-foreground">This device</p>
      <p class="truncate font-medium">{thisName}</p>
    </div>
    <svg
      aria-hidden="true"
      viewBox="0 0 64 16"
      class="beam h-4 w-10 shrink-0 text-primary sm:w-28"
      class:calm
      class:flip={direction === 'get'}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path class="beam-line" d="M2 8h56" pathLength="1" />
      <path class="beam-head" d="m52 2 7 6-7 6" />
    </svg>
    <div class="min-w-0 flex-1 rounded-lg border border-border px-3 py-2">
      <p class="text-xs text-muted-foreground">Other device</p>
      <p class="truncate font-medium">{otherName}</p>
    </div>
  </div>

  <div class="space-y-1" class:settle={!calm}>
    <p class="text-sm text-muted-foreground">{directionLine(direction, thisName, otherName)}</p>
    <p role="status" class="font-medium">
      {text ? text.headline : FINISHED_SENDING}
    </p>
    {#if showMatch}
      <p class="flex items-center gap-2 font-medium">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          class="size-5 shrink-0 text-primary"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m5 12 5 5 9-10" />
        </svg>
        {MATCH_LINE}
      </p>
    {/if}
  </div>

  {#if text && text.perCollection.length > 0}
    <ul class="list-disc pl-5 text-sm">
      {#each text.perCollection as line (line)}
        <li>{line}</li>
      {/each}
    </ul>
  {/if}
  {#each text?.problems ?? [] as p (p)}
    <p role="alert" class="rounded-md border border-border p-2 text-sm">⚠ {p}</p>
  {/each}

  {#if holds}{@render holds()}{/if}

  {#if next || onback}
    <div class="flex flex-wrap gap-2">
      {#if next}
        <button type="button" class="{btn} bg-primary text-primary-foreground" onclick={onreverse}>
          {OTHER_DIRECTION}
        </button>
      {/if}
      {#if onback}
        <button
          type="button"
          class="{btn} {next ? 'border border-border' : 'bg-primary text-primary-foreground'}"
          onclick={onback}
        >
          {next ? 'Back to start' : 'Done'}
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .flip {
    transform: scaleX(-1);
  }
  /* The one success moment: the line draws once, then the arrow head and the text settle. */
  @media (prefers-reduced-motion: no-preference) {
    .beam:not(.calm) .beam-line {
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      animation: beam-draw 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .beam:not(.calm) .beam-head {
      opacity: 0;
      animation: beam-fade 150ms ease-out 450ms forwards;
    }
    .settle {
      animation: settle 250ms ease-out 450ms backwards;
    }
  }
  @keyframes beam-draw {
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes beam-fade {
    to {
      opacity: 1;
    }
  }
  @keyframes settle {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
</style>

<script lang="ts">
  import { gridCells, gridSummary } from '../loop-view';

  interface Props {
    total: number;
    /** Whether part i (0-based) has been received. Read again whenever `seen` changes. */
    has: (i: number) => boolean;
    seen: number;
  }
  let { total, has, seen }: Props = $props();

  const cells = $derived.by(() => {
    void seen;
    return gridCells(total, has);
  });
</script>

<div class="space-y-2">
  <ul class="m-0 flex list-none flex-wrap gap-1 p-0" aria-label="Parts received">
    {#each cells as cell (cell.part)}
      <li
        class="cell flex size-7 items-center justify-center rounded border border-border text-xs"
        class:filled={cell.filled}
        aria-label={cell.label}
      >
        <!-- A tick as well as a fill, so colour is never the only signal. -->
        {cell.filled ? '✓' : cell.part}
      </li>
    {/each}
  </ul>
  <p role="status" aria-live="polite" class="text-sm">{gridSummary(seen, total)}</p>
</div>

<style>
  .cell {
    transition:
      background-color 180ms ease,
      color 180ms ease;
  }
  .filled {
    background-color: var(--color-primary);
    color: var(--color-primary-foreground);
  }
  @media (prefers-reduced-motion: reduce) {
    .cell {
      transition: none;
    }
  }
</style>

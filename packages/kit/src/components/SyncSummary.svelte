<script lang="ts">
  import type { ApplyReport } from '@ossuary/core';
  import { summarize } from '../messages';

  interface Props {
    report: ApplyReport;
    /** Turns a device id into its name. */
    nameOf?: (id: string) => string | undefined;
    onreverse?: () => void;
    onback?: () => void;
  }
  let { report, nameOf, onreverse, onback }: Props = $props();

  const text = $derived(summarize(report, nameOf));
  const btn =
    'rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<div class="space-y-3">
  <p role="status" class="text-sm font-medium">{text.headline}</p>
  {#if text.perCollection.length > 0}
    <ul class="list-disc pl-5 text-sm">
      {#each text.perCollection as line (line)}
        <li>{line}</li>
      {/each}
    </ul>
  {/if}
  {#each text.problems as p (p)}
    <p role="alert" class="rounded-md border border-border p-2 text-sm">⚠ {p}</p>
  {/each}
  {#if onreverse || onback}
    <div class="flex flex-wrap gap-2">
      {#if onreverse}
        <button type="button" class="{btn} bg-primary text-primary-foreground" onclick={onreverse}>
          Do the other direction
        </button>
      {/if}
      {#if onback}
        <button type="button" class="{btn} border border-border" onclick={onback}>
          Back to start
        </button>
      {/if}
    </div>
  {/if}
</div>

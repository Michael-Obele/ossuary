<script lang="ts">
  import { DEMO_ONLY } from '../messages';

  interface Props {
    /** The app passes `meta.demo`. */
    demo: boolean;
    /** Extra words after the fixed line, such as "Not for real patients." */
    note?: string;
  }
  let { demo, note = '' }: Props = $props();
</script>

{#if demo}
  <p role="note" class="rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground">
    <span aria-hidden="true">⚑ </span><strong>{DEMO_ONLY}.</strong>
    {note}
  </p>
{/if}

<script lang="ts">
  import { nameCount } from '../pair-view';

  interface Props {
    id: string;
    label: string;
    value: string;
  }
  let { id, label, value = $bindable() }: Props = $props();

  const count = $derived(nameCount(value));
</script>

<div class="space-y-1">
  <label class="block text-sm font-medium" for={id}>{label}</label>
  <input
    {id}
    class="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    bind:value
    autocomplete="off"
    aria-describedby="{id}-count"
    aria-invalid={count.over > 0}
  />
  <p
    id="{id}-count"
    class="text-sm {count.over > 0 ? 'font-medium text-destructive' : 'text-muted-foreground'}"
  >
    {count.text}
  </p>
</div>

<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import type { Ossuary } from '../ossuary.svelte';
  import { LEAVE_DEMO, demoLeaveAllowed, leaveDemo, type LeaveIntent } from '../demo-mode';

  interface Props {
    ossuary: Ossuary;
    /** The app's name for the mode flag, such as "visits". */
    app: string;
    /** Opens with this choice already made, for the Start and Join pages. */
    intent?: LeaveIntent | null;
    /** Called after the demo data is gone and the mode is off. The app loads the real store. */
    onleft: (intent: LeaveIntent) => void;
  }
  let { ossuary, app, intent: first = null, onleft }: Props = $props();

  let intent = $state<LeaveIntent | null>(untrack(() => first));
  let typed = $state('');
  let busy = $state(false);
  let error = $state('');
  let records = $state(0);
  let input = $state<HTMLInputElement>();

  const allowed = $derived(demoLeaveAllowed(typed));
  const btn =
    'min-h-11 rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  onMount(() => {
    void ossuary.recordCount().then((n) => (records = n));
  });

  async function choose(next: LeaveIntent) {
    intent = next;
    error = '';
    await tick();
    input?.focus();
  }

  async function go(e: SubmitEvent) {
    e.preventDefault();
    if (!intent || !allowed || busy) return;
    busy = true;
    error = '';
    const ok = await leaveDemo(ossuary, globalThis.localStorage, app, typed).catch(() => false);
    busy = false;
    if (ok) onleft(intent);
    else error = LEAVE_DEMO.failed;
  }
</script>

<section class="space-y-4" aria-labelledby="leave-demo-title">
  <div class="space-y-1">
    <h2 id="leave-demo-title" class="text-lg font-semibold">{LEAVE_DEMO.title}</h2>
    <p class="text-sm text-muted-foreground">{LEAVE_DEMO.body}</p>
  </div>

  <div class="grid gap-2 sm:grid-cols-2" role="group" aria-label="What to do next">
    {#each ['start', 'join'] as const as choice (choice)}
      <button
        type="button"
        class="{btn} border border-border aria-pressed:border-primary aria-pressed:bg-secondary"
        aria-pressed={intent === choice}
        onclick={() => choose(choice)}
      >
        {LEAVE_DEMO[choice]}
      </button>
    {/each}
  </div>

  {#if intent}
    <form class="space-y-3 rounded-lg border border-border p-4" onsubmit={go}>
      <p class="text-sm">{LEAVE_DEMO.warn(records)}</p>
      <div class="space-y-1">
        <label class="block text-sm font-medium" for="demo-confirm">{LEAVE_DEMO.type}</label>
        <input
          id="demo-confirm"
          bind:this={input}
          bind:value={typed}
          autocomplete="off"
          autocapitalize="none"
          class="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>
      {#if error}<p role="alert" class="text-sm text-destructive">{error}</p>{/if}
      <div class="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!allowed || busy}
          class="{btn} bg-primary text-primary-foreground disabled:opacity-50"
        >
          {busy ? 'Removing.' : LEAVE_DEMO.go(intent)}
        </button>
        <button type="button" class="{btn} border border-border" onclick={() => (intent = null)}>
          {LEAVE_DEMO.cancel}
        </button>
      </div>
    </form>
  {/if}
</section>

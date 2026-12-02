<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { Circle } from '@ossuary/core';
  import type { Ossuary } from '../ossuary.svelte';
  import {
    JOIN_DOORS,
    JOIN_DOOR_HINTS,
    hasCamera,
    joinDoorOrder,
    readJoinText,
    type JoinDoor,
    type JoinReadError
  } from '../pair-view';
  import { isNative } from '../native';
  import type { ScanEnv } from '../scanner';
  import JoinHandler from './JoinHandler.svelte';
  import QrScanner from './QrScanner.svelte';
  import TypeCode from './TypeCode.svelte';

  interface Props {
    ossuary: Ossuary;
    onjoined?: () => void;
    /** Test hooks: whether this device has a camera, and the camera itself. */
    camera?: () => Promise<boolean>;
    scanEnv?: ScanEnv;
  }
  let {
    ossuary,
    onjoined,
    camera = () => (isNative() ? Promise.resolve(true) : hasCamera()),
    scanEnv
  }: Props = $props();

  let cam = $state<boolean | null>(null);
  let door = $state<JoinDoor | null>(null);
  let scanning = $state(false);
  let chosen = $state<Circle | null>(null);
  let pasted = $state('');
  let problem = $state<JoinReadError | null>(null);
  let pasteBox = $state<HTMLTextAreaElement>();

  const order = $derived(cam === null ? [] : joinDoorOrder(cam));

  onMount(() => {
    void camera().then(async (has) => {
      cam = has;
      door = joinDoorOrder(has)[0];
      // No camera: the box is the first thing, ready to take a paste.
      if (door === 'paste') {
        await tick();
        pasteBox?.focus();
      }
    });
  });

  async function pick(d: JoinDoor) {
    door = d;
    problem = null;
    if (d !== 'scan') scanning = false;
    if (d === 'paste') {
      await tick();
      pasteBox?.focus();
    }
  }

  function take(text: string): boolean {
    const r = readJoinText(text);
    if (r.ok) {
      problem = null;
      chosen = r.circle;
      scanning = false;
      return true;
    }
    problem = r.error;
    return false;
  }

  function submitPaste(e: SubmitEvent) {
    e.preventDefault();
    if (pasted.trim() === '') {
      problem = { text: 'Paste the join link or the code first.' };
      return;
    }
    take(pasted);
  }

  const btn =
    'min-h-11 rounded-md border border-border px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const door_ = 'group rounded-lg border border-border bg-card text-card-foreground';
  const summary =
    'flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden';
</script>

{#if chosen}
  <div class="space-y-3">
    <JoinHandler {ossuary} circle={chosen} {onjoined} />
    {#if ossuary.status !== 'ready'}
      <button type="button" class={btn} onclick={() => (chosen = null)}>
        Use a different link or code
      </button>
    {/if}
  </div>
{:else}
  <section class="space-y-4" aria-labelledby="doors-title">
    <div class="space-y-1">
      <h2 id="doors-title" class="text-lg font-semibold">Get the code from the other device</h2>
      <p class="text-sm text-muted-foreground">
        On the other device, open the circle and choose Add another device. Then pick the way that
        suits you.
      </p>
      <p class="text-sm text-muted-foreground">
        A web copy and an app copy on one phone are two separate devices. Join in the one you will
        use.
      </p>
    </div>

    {#if cam === null}
      <p role="status" class="text-sm text-muted-foreground">Looking for a camera.</p>
    {:else}
      <div class="space-y-2">
        {#each order as d (d)}
          <details
            class={door_}
            name="join-door"
            open={door === d}
            ontoggle={(e) => {
              if (e.currentTarget.open && door !== d) void pick(d);
            }}
          >
            <summary class={summary}>
              <span class="flex flex-col">
                <span class="font-medium">{JOIN_DOORS[d]}</span>
                <span class="text-sm text-muted-foreground">{JOIN_DOOR_HINTS[d]}</span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                class="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div class="space-y-3 px-4 pb-4">
              {#if d === 'scan'}
                {#if !scanning}
                  <p class="text-sm">
                    The camera reads the code on the other screen. It does not record or send
                    anything.
                  </p>
                  <button
                    type="button"
                    class="{btn} bg-primary text-primary-foreground"
                    onclick={() => (scanning = true)}
                  >
                    Turn on the camera
                  </button>
                {:else}
                  <QrScanner
                    env={scanEnv}
                    fallbacks={false}
                    onread={(t: string) => {
                      take(t);
                    }}
                  />
                {/if}
                {#if problem && door === 'scan'}
                  <p role="alert" class="text-sm font-medium text-destructive">{problem.text}</p>
                {/if}
                <button type="button" class={btn} onclick={() => pick('paste')}>
                  Paste a link instead
                </button>
              {:else if d === 'paste'}
                <form class="space-y-3" onsubmit={submitPaste}>
                  <div class="space-y-1">
                    <label class="block text-sm font-medium" for="join-paste">
                      Paste a join link or code
                    </label>
                    <textarea
                      id="join-paste"
                      bind:this={pasteBox}
                      bind:value={pasted}
                      oninput={(e) => {
                        problem = null;
                        // A paste is read at once. Typing waits for the button.
                        if ((e as unknown as InputEvent).inputType === 'insertFromPaste')
                          take(pasted);
                      }}
                      aria-describedby="join-paste-help"
                      class="min-h-24 w-full rounded-md border border-border bg-background p-3 font-mono text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      spellcheck="false"
                      autocomplete="off"
                      autocapitalize="off"></textarea>
                    <p id="join-paste-help" class="text-sm text-muted-foreground">
                      The whole link, the part that starts with v1., the lines of a code, or a
                      message that holds one.
                    </p>
                  </div>
                  {#if problem && door === 'paste'}
                    <p role="alert" class="text-sm font-medium text-destructive">{problem.text}</p>
                  {/if}
                  <button type="submit" class="{btn} bg-primary text-primary-foreground">
                    Continue
                  </button>
                </form>
              {:else}
                <TypeCode onread={(c: Circle) => (chosen = c)} />
              {/if}
            </div>
          </details>
        {/each}
      </div>
    {/if}
  </section>
{/if}

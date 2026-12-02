<script lang="ts">
  import { renderQr } from '@ossuary/transport';
  import { joinCode, type Circle } from '@ossuary/core';
  import { smsLink } from '@ossuary/transport';
  import { matrixPath, viewSize } from '../loop-view';
  import { NATIVE_CODE_NOTE, SHARE_WARNINGS } from '../pair-view';
  import { textShareAvailable, type ShareNav } from '../sync-view';

  interface Props {
    circle: Circle;
    /** The text another device reads: the full link on the web, the bare `v1.` text in the app. */
    link: string;
    native?: boolean;
    onback: () => void;
    /** Test hooks. They default to the browser's own. */
    nav?: ShareNav;
    copy?: (text: string) => Promise<void>;
    open?: (url: string) => void;
  }
  let {
    circle,
    link,
    native = false,
    onback,
    nav = typeof navigator === 'undefined' ? undefined : navigator,
    copy = (t) => navigator.clipboard.writeText(t),
    open = (url) => {
      location.href = url;
    }
  }: Props = $props();

  let note = $state('');

  const drawn = $derived.by(() => {
    try {
      const qr = renderQr(link, 'M');
      return { d: matrixPath(qr.matrix), side: viewSize(qr.size) };
    } catch {
      return null;
    }
  });
  const code = $derived(joinCode(circle));
  const lines = $derived(code.split('\n'));
  const canShare = $derived(textShareAvailable(nav));

  async function copyText(text: string, what: string) {
    try {
      await copy(text);
      note = `${what} copied.`;
    } catch {
      note = 'Copy did not work. Select the text and copy it by hand.';
    }
  }

  async function share() {
    try {
      await nav?.share?.({ text: link });
    } catch (e) {
      if ((e as { name?: string })?.name !== 'AbortError') note = 'Sharing did not work. Try Copy.';
    }
  }

  const btn =
    'min-h-11 rounded-md border border-border px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const door = 'group rounded-lg border border-border bg-card text-card-foreground';
  const summary =
    'flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden';
</script>

<section class="space-y-4" aria-labelledby="add-title">
  <div class="space-y-1">
    <h2 id="add-title" class="text-lg font-semibold">Add another device</h2>
    <p class="text-sm text-muted-foreground">
      On the other device, open this app and choose Join a circle. Then pick one way to hand it the
      code.
    </p>
  </div>

  <div class="space-y-2">
    <details class={door} name="add-door" open>
      <summary class={summary}>
        <span class="flex flex-col">
          <span class="font-medium">Show a code (QR)</span>
          <span class="text-sm text-muted-foreground">Best when you are side by side.</span>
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
        <p class="text-sm">The other device scans this with its camera.</p>
        {#if drawn}
          <svg
            role="img"
            aria-label="Join code for {circle.name}"
            viewBox={`0 0 ${drawn.side} ${drawn.side}`}
            shape-rendering="crispEdges"
            class="aspect-square h-auto w-full max-w-xs rounded-md bg-white"
          >
            <rect width={drawn.side} height={drawn.side} fill="#fff" />
            <path d={drawn.d} fill="#000" />
          </svg>
        {:else}
          <p role="alert" class="text-sm">
            The code could not be drawn. Use Send a link or Read it out instead.
          </p>
        {/if}
        {#each SHARE_WARNINGS.qr as w (w)}
          <p class="border-l-4 border-warning bg-muted p-3 text-sm" role="note">{w}</p>
        {/each}
        {#if native}<p class="text-sm">{NATIVE_CODE_NOTE}</p>{/if}
      </div>
    </details>

    <details class={door} name="add-door">
      <summary class={summary}>
        <span class="flex flex-col">
          <span class="font-medium">Send a link</span>
          <span class="text-sm text-muted-foreground">
            Best when you are apart. Copy it, share it or text it.
          </span>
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
        <label class="block text-sm font-medium" for="pair-link">
          {native ? 'Join text' : 'Join link'}
        </label>
        <input
          id="pair-link"
          class="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm"
          readonly
          value={link}
        />
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class={btn}
            onclick={() => copyText(link, native ? 'Text' : 'Link')}
          >
            Copy
          </button>
          {#if canShare}
            <button type="button" class={btn} onclick={share}>Share</button>
          {/if}
          <button type="button" class={btn} onclick={() => open(smsLink(undefined, link))}>
            Open Messages
          </button>
        </div>
        {#if native}<p class="text-sm">{NATIVE_CODE_NOTE}</p>{/if}
        <div class="space-y-2 border-l-4 border-warning bg-muted p-3 text-sm" role="note">
          {#each [...SHARE_WARNINGS.link, ...SHARE_WARNINGS.messages] as w (w)}
            <p>{w}</p>
          {/each}
        </div>
      </div>
    </details>

    <details class={door} name="add-door">
      <summary class={summary}>
        <span class="flex flex-col">
          <span class="font-medium">Read it out</span>
          <span class="text-sm text-muted-foreground">Best on a phone call or on paper.</span>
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
        <p class="text-sm">
          For two people who can only talk or write on paper. The other device chooses Join a
          circle, then Type a code. Each line ends with two letters or numbers that check it.
        </p>
        <div
          role="group"
          aria-label="Join code, {lines.length} lines"
          class="flex gap-3 overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-base leading-7"
        >
          <div aria-hidden="true" class="text-right text-muted-foreground select-none">
            {#each { length: lines.length }, i (i)}<div>{i + 1}</div>{/each}
          </div>
          <pre class="m-0"><code>{code}</code></pre>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class={btn} onclick={() => copyText(code, 'Code')}>
            Copy the code
          </button>
        </div>
        <div class="space-y-2 border-l-4 border-warning bg-muted p-3 text-sm" role="note">
          {#each SHARE_WARNINGS.code as w (w)}
            <p>{w}</p>
          {/each}
        </div>
      </div>
    </details>
  </div>

  <p role="status" aria-live="polite" class="min-h-5 text-sm">{note}</p>

  <button type="button" class="{btn} bg-primary text-primary-foreground" onclick={onback}>
    Done adding
  </button>
</section>

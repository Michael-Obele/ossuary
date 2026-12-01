<script lang="ts">
  import { smsLink } from '@ossuary/transport';
  import {
    chunkRows,
    importText,
    messagesLabel,
    textShareAvailable,
    totalMessages,
    type Imported,
    type ShareNav
  } from '../sync-view';

  interface Props {
    /** Sealed chunks to send as text. Leave empty to show only the paste box. */
    chunks?: readonly Uint8Array[];
    canImport?: boolean;
    onimport: (read: Imported) => void;
    /** Test hooks. They default to the browser's own. */
    nav?: ShareNav;
    copy?: (text: string) => Promise<void>;
    open?: (url: string) => void;
  }
  let {
    chunks = [],
    canImport = false,
    onimport,
    nav = typeof navigator === 'undefined' ? undefined : navigator,
    copy = (t) => navigator.clipboard.writeText(t),
    open = (url) => {
      location.href = url;
    }
  }: Props = $props();

  let pasted = $state('');
  let note = $state('');

  const rows = $derived(chunkRows(chunks));
  const canShare = $derived(textShareAvailable(nav));

  async function copyPart(i: number) {
    try {
      await copy(rows[i].text);
      note = `Part ${rows[i].part} copied.`;
    } catch {
      note = 'Copy did not work. Select the text and copy it by hand.';
    }
  }

  async function sharePart(i: number) {
    try {
      await nav?.share?.({ text: rows[i].text });
    } catch (e) {
      if ((e as { name?: string })?.name !== 'AbortError') note = 'Sharing did not work. Try Copy.';
    }
  }

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!pasted.trim()) return;
    const read = importText(pasted);
    // Keep the text when it could not be read, so it can be fixed.
    if (read.envelopes.length > 0) pasted = '';
    onimport(read);
  }

  const btn =
    'rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<div class="space-y-4">
  {#if rows.length > 0}
    <section class="space-y-3" aria-label="Send as text">
      <p class="text-sm">
        Send each part as a text message to the other device. In all it costs
        {messagesLabel(totalMessages(rows))}.
      </p>
      <ol class="m-0 list-none space-y-3 p-0">
        {#each rows as row, i (row.part)}
          <li class="space-y-2 rounded-md border border-border p-2">
            <p class="text-sm font-medium">{row.label}</p>
            <p class="max-h-16 overflow-hidden font-mono text-xs break-all">{row.text}</p>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class={btn}
                aria-label="Open Messages with part {row.part}"
                onclick={() => open(smsLink(undefined, row.text))}
              >
                Open Messages
              </button>
              {#if canShare}
                <button
                  type="button"
                  class={btn}
                  aria-label="Share part {row.part}"
                  onclick={() => sharePart(i)}
                >
                  Share
                </button>
              {/if}
              <button
                type="button"
                class={btn}
                aria-label="Copy part {row.part}"
                onclick={() => copyPart(i)}
              >
                Copy
              </button>
            </div>
          </li>
        {/each}
      </ol>
      <p role="status" aria-live="polite" class="text-sm">{note}</p>
    </section>
  {/if}
  {#if canImport}
    <form class="space-y-2" onsubmit={submit} aria-label="Bring in text">
      <label class="block text-sm font-medium" for="exchange-paste">
        Paste the messages from the other device. You can paste the whole thread.
      </label>
      <textarea
        id="exchange-paste"
        class="min-h-24 w-full rounded-md border border-border bg-background p-2 font-mono text-sm"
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
  {/if}
</div>

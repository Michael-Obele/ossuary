<script lang="ts">
  import { tick } from 'svelte';
  import type { Circle } from '@ossuary/core';
  import { readTypedLines, type JoinReadError } from '../pair-view';

  interface Props {
    /** Called with the circle when every line checks out. */
    onread: (circle: Circle) => void;
  }
  let { onread }: Props = $props();

  // One row per line of the code, so a wrong line can be marked where it is.
  let rows = $state(['']);
  let error = $state<JoinReadError | null>(null);
  let bad = $state(-1);
  let inputs = $state<(HTMLInputElement | undefined)[]>([]);

  async function focusRow(i: number) {
    await tick();
    inputs[i]?.focus();
  }

  function edit() {
    error = null;
    bad = -1;
  }

  function key(e: KeyboardEvent, i: number) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (i === rows.length - 1 && rows[i].trim() !== '') rows.push('');
      void focusRow(Math.min(i + 1, rows.length - 1));
    } else if (e.key === 'Backspace' && rows[i] === '' && i > 0) {
      e.preventDefault();
      rows.splice(i, 1);
      edit();
      void focusRow(i - 1);
    }
  }

  // A pasted block with line breaks fills the rows from this one down.
  function paste(e: ClipboardEvent, i: number) {
    const text = e.clipboardData?.getData('text') ?? '';
    const parts = text.split(/\r\n|[\n\r]/).filter((l) => l.trim() !== '');
    if (parts.length < 2) return;
    e.preventDefault();
    rows.splice(i, 1, ...parts);
    edit();
    void focusRow(i + parts.length - 1);
  }

  function check(e: SubmitEvent) {
    e.preventDefault();
    // Empty rows go first, so the line numbers in the answer match the rows on screen.
    const kept = rows.filter((l) => l.trim() !== '');
    rows = kept.length > 0 ? kept : [''];
    const r = readTypedLines(rows);
    if (r.ok) {
      edit();
      onread(r.circle);
      return;
    }
    error = r.error;
    const at = r.error.line !== undefined && r.error.line <= rows.length ? r.error.line - 1 : -1;
    bad = at;
    void focusRow(at >= 0 ? at : rows.length - 1);
  }
</script>

<form class="space-y-3" onsubmit={check} aria-label="Type a code">
  <p class="text-sm">
    Type each line of the code. Spaces, dashes and small letters are fine. Press Enter after a line.
  </p>
  <div class="space-y-2">
    {#each { length: rows.length }, i (i)}
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <label class="w-14 shrink-0 text-sm font-medium" for="type-line-{i}">Line {i + 1}</label>
          <input
            id="type-line-{i}"
            bind:this={inputs[i]}
            bind:value={rows[i]}
            oninput={edit}
            onkeydown={(e) => key(e, i)}
            onpaste={(e) => paste(e, i)}
            class="min-h-11 w-full rounded-md border bg-background px-3 py-2 font-mono text-base uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary {bad ===
            i
              ? 'border-destructive'
              : 'border-border'}"
            autocomplete="off"
            autocapitalize="characters"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint="next"
            aria-invalid={bad === i}
            aria-describedby={bad === i ? 'type-error' : undefined}
          />
        </div>
        {#if error && bad === i}
          <p id="type-error" role="alert" class="pl-16 text-sm font-medium text-destructive">
            {error.text}
          </p>
        {/if}
      </div>
    {/each}
  </div>
  {#if error && bad < 0}
    <p id="type-error" role="alert" class="text-sm font-medium text-destructive">{error.text}</p>
  {/if}
  <div class="flex flex-wrap gap-2">
    <button
      type="button"
      class="min-h-11 rounded-md border border-border px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      onclick={() => {
        rows.push('');
        void focusRow(rows.length - 1);
      }}
    >
      Add a line
    </button>
    <button
      type="submit"
      class="min-h-11 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      Check the code
    </button>
  </div>
</form>

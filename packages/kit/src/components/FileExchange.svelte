<script lang="ts">
  import { fileName, packFile } from '@ossuary/transport';
  import { fileShareMethod, importFiles, type Imported, type ShareNav } from '../sync-view';
  import { getNativeSaver } from '../native';

  interface Props {
    /** Sealed chunks to hand over. Leave empty to show only the import side. */
    chunks?: readonly Uint8Array[];
    kind: 'request' | 'response';
    circleName: string;
    /** Show the picker for files from the other device. */
    canImport?: boolean;
    onimport: (read: Imported) => void;
    /** Test hooks. They default to the browser's own. */
    nav?: ShareNav;
    now?: () => Date;
    save?: (file: File) => void;
  }
  let {
    chunks = [],
    kind,
    circleName,
    canImport = false,
    onimport,
    nav = typeof navigator === 'undefined' ? undefined : navigator,
    now = () => new Date(),
    save = download
  }: Props = $props();

  let note = $state('');

  const file = $derived(
    chunks.length === 0
      ? undefined
      : new File([packFile(chunks) as BlobPart], fileName(circleName, kind, now()), {
          type: 'application/octet-stream'
        })
  );
  const method = $derived(file ? fileShareMethod(nav, [file]) : 'download');

  function download(f: File) {
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function saveFile() {
    if (!file) return;
    save(file);
    note = 'The file was saved. Send it to the other device.';
  }

  async function shareFile() {
    if (!file) return;
    try {
      await nav?.share?.({ files: [file], title: file.name });
      note = '';
    } catch (e) {
      // Closing the share sheet is not a failure.
      if ((e as { name?: string })?.name === 'AbortError') return;
      saveFile();
    }
  }

  async function shareNative() {
    if (!file) return;
    const send = getNativeSaver();
    if (!send) return saveFile();
    try {
      await send(file);
      note = '';
    } catch (e) {
      // Closing the share sheet is not a failure.
      if (/cancel|abort|dismiss/i.test(String((e as { message?: string })?.message ?? e))) return;
      note = 'The file could not be shared. Try again.';
    }
  }

  async function pick(e: Event & { currentTarget: HTMLInputElement }) {
    const picked = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = '';
    if (picked.length === 0) return;
    const read = await Promise.all(
      picked.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }))
    );
    onimport(importFiles(read));
  }

  const btn =
    'rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<div class="space-y-4">
  {#if file}
    <section class="space-y-2" aria-label="Send a file">
      <p class="text-sm">
        Save one file and send it to the other device. It holds {chunks.length}
        {chunks.length === 1 ? 'part' : 'parts'}.
      </p>
      <div class="flex flex-wrap gap-2">
        {#if method === 'native'}
          <button
            type="button"
            class="{btn} bg-primary text-primary-foreground"
            onclick={shareNative}
          >
            Share the file
          </button>
        {:else if method === 'share'}
          <button
            type="button"
            class="{btn} bg-primary text-primary-foreground"
            onclick={shareFile}
          >
            Share the file
          </button>
          <button type="button" class="{btn} border border-border" onclick={saveFile}>
            Save the file
          </button>
        {:else}
          <button type="button" class="{btn} bg-primary text-primary-foreground" onclick={saveFile}>
            Save the file
          </button>
        {/if}
      </div>
      <p class="text-sm text-muted-foreground">{file.name}</p>
      <p role="status" aria-live="polite" class="text-sm">{note}</p>
    </section>
  {/if}
  {#if canImport}
    <section class="space-y-1" aria-label="Bring in a file">
      <label class="block text-sm font-medium" for="exchange-files">
        Pick the file from the other device. You can pick more than one.
      </label>
      <input
        id="exchange-files"
        type="file"
        multiple
        accept=".ossuary,application/octet-stream"
        onchange={pick}
        class="text-sm"
      />
    </section>
  {/if}
</div>

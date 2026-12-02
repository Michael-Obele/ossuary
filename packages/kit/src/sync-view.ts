// Pure helpers for the sync screen, kept out of the components so Bun can test them.
import {
  parseFrameText,
  parseSmsText,
  smsParts,
  smsText,
  unpackFile,
  PROFILES
} from '@ossuary/transport';
import type { ProfileName } from '@ossuary/transport';
import type { ApplyReport } from '@ossuary/core';
import { DAMAGED_TEXT, EMPTY_FILE, NO_PARTS, fileProblem } from './messages';
import { isNative } from './native';

export type SyncState =
  | 'idle'
  | 'showingRequest'
  | 'scanningRequest'
  | 'showingResponse'
  | 'scanningResponse'
  | 'done'
  | 'failed';
export type SyncEvent =
  'ask' | 'answer' | 'scan-answer' | 'got-request' | 'complete' | 'fail' | 'reset';
export type Tab = 'camera' | 'file' | 'text';

/** The two ways a sync starts. The first-run guide names them, so they live in one place. */
export const ASK_LABEL = 'Ask for updates';
export const ANSWER_LABEL = 'Answer a request';

export const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'camera', label: 'Camera' },
  { id: 'file', label: 'File' },
  { id: 'text', label: 'Text' }
];

const MOVES: Record<SyncState, Partial<Record<SyncEvent, SyncState>>> = {
  idle: { ask: 'showingRequest', answer: 'scanningRequest' },
  showingRequest: { 'scan-answer': 'scanningResponse', fail: 'failed', reset: 'idle' },
  scanningRequest: { 'got-request': 'showingResponse', fail: 'failed', reset: 'idle' },
  showingResponse: { complete: 'done', fail: 'failed', reset: 'idle' },
  scanningResponse: { complete: 'done', fail: 'failed', reset: 'idle' },
  // "Do the other direction" starts a fresh exchange straight from the summary.
  done: { ask: 'showingRequest', answer: 'scanningRequest', reset: 'idle' },
  failed: { reset: 'idle' }
};

/** An event that does not fit the state leaves it alone. */
export function nextState(s: SyncState, e: SyncEvent): SyncState {
  return MOVES[s][e] ?? s;
}

/** Biggest sealed chunk for the carrier. The Text tab uses the SMS size, File the file size. */
export function budgetFor(tab: Tab, profile: ProfileName): number {
  if (tab === 'text') return PROFILES.sms.maxSealedBytes;
  if (tab === 'file') return PROFILES.file.maxSealedBytes;
  return PROFILES[profile].maxSealedBytes;
}

// --- Web Share ---------------------------------------------------------

export interface ShareNav {
  canShare?: (data: { files?: File[]; text?: string }) => boolean;
  share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
}

/**
 * Share the file when the browser can share files; otherwise save it to the device.
 * Inside the Android app neither works (a WebView cannot share files or save a download), so
 * the app's own saver is used instead.
 */
export function fileShareMethod(
  nav: ShareNav | undefined,
  files: File[],
  native: boolean = isNative()
): 'share' | 'download' | 'native' {
  if (native) return 'native';
  try {
    return nav?.share && nav.canShare?.({ files }) === true ? 'share' : 'download';
  } catch {
    return 'download';
  }
}

export function textShareAvailable(nav: ShareNav | undefined): boolean {
  return typeof nav?.share === 'function';
}

// --- Text tab ----------------------------------------------------------

export interface ChunkRow {
  part: number;
  text: string;
  /** How many text messages this part costs. */
  messages: number;
  label: string;
}

export function messagesLabel(n: number): string {
  return `${n} text ${n === 1 ? 'message' : 'messages'}`;
}

export function chunkRows(chunks: readonly Uint8Array[]): ChunkRow[] {
  return chunks.map((c, i) => {
    const text = smsText(c);
    const messages = smsParts(text);
    return {
      part: i + 1,
      text,
      messages,
      label: `Part ${i + 1} of ${chunks.length}: ${messagesLabel(messages)}`
    };
  });
}

export function totalMessages(rows: readonly ChunkRow[]): number {
  return rows.reduce((n, r) => n + r.messages, 0);
}

// --- Reading what came in ----------------------------------------------

export interface Imported {
  envelopes: Uint8Array[];
  /** One plain sentence per input that could not be used. */
  problems: string[];
}

/** Reads several files. A bad file is named and skipped; the good ones still count. */
export function importFiles(files: readonly { name: string; bytes: Uint8Array }[]): Imported {
  const out: Imported = { envelopes: [], problems: [] };
  for (const f of files) {
    const r = unpackFile(f.bytes);
    if (r.ok) out.envelopes.push(...r.value);
    else out.problems.push(fileProblem(f.name, r.error));
  }
  if (files.length > 0 && out.envelopes.length === 0 && out.problems.length === 0) {
    out.problems.push(EMPTY_FILE);
  }
  return out;
}

/** Reads a whole pasted thread of text messages. */
export function importText(pasted: string): Imported {
  const r = parseSmsText(pasted);
  if (!r.ok) return { envelopes: [], problems: [DAMAGED_TEXT] };
  if (r.value.length === 0) {
    return { envelopes: [], problems: [NO_PARTS] };
  }
  return { envelopes: r.value, problems: [] };
}

/** One scanned or pasted camera frame. Returns undefined when it is not one of ours. */
export function importFrame(text: string): Uint8Array | undefined {
  const r = parseFrameText(text.trim());
  return r.ok ? r.value : undefined;
}

// --- Combining results -------------------------------------------------

export function addReports(a: ApplyReport, b: ApplyReport): ApplyReport {
  const byCollection = { ...a.byCollection };
  for (const [k, n] of Object.entries(b.byCollection)) byCollection[k] = (byCollection[k] ?? 0) + n;
  return {
    applied: a.applied + b.applied,
    duplicate: a.duplicate + b.duplicate,
    rejected: {
      'clock-drift': a.rejected['clock-drift'] + b.rejected['clock-drift'],
      schema: a.rejected.schema + b.rejected.schema,
      malformed: a.rejected.malformed + b.rejected.malformed
    },
    driftDevices: [...new Set([...a.driftDevices, ...b.driftDevices])],
    byCollection
  };
}

export const emptyReport = (): ApplyReport => ({
  applied: 0,
  duplicate: 0,
  rejected: { 'clock-drift': 0, schema: 0, malformed: 0 },
  driftDevices: [],
  byCollection: {}
});

import { encode } from 'uqr';
import { BadEncoding, decodeBase45, encodeBase45 } from './base45';
import type { Ecc } from './profiles';

const PREFIX = 'OS1:';
const SUFFIX = '.';

export type FrameError = 'NotAFrame' | 'BadEncoding';
export type FrameResult = { ok: true; value: Uint8Array } | { ok: false; error: FrameError };

export function frameText(envelope: Uint8Array): string {
  return PREFIX + encodeBase45(envelope) + SUFFIX;
}

/** Never throws. Strips exactly one trailing dot. */
export function parseFrameText(text: unknown): FrameResult {
  if (typeof text !== 'string' || !text.startsWith(PREFIX) || !text.endsWith(SUFFIX)) {
    return { ok: false, error: 'NotAFrame' };
  }
  try {
    return { ok: true, value: decodeBase45(text.slice(PREFIX.length, -SUFFIX.length)) };
  } catch (e) {
    if (e instanceof BadEncoding) return { ok: false, error: 'BadEncoding' };
    throw e;
  }
}

export interface RenderedQr {
  /** true is a dark module. No quiet zone; the drawer adds 4 modules. */
  matrix: boolean[][];
  version: number;
  size: number;
}

export function renderQr(text: string, ecc: Ecc = 'M'): RenderedQr {
  // border 0 and no ECC boost: the version must reflect the profile, not spare room.
  const qr = encode(text, { ecc, border: 0, boostEcc: false });
  return { matrix: qr.data, version: qr.version, size: qr.size };
}

/** Yields chunks in order, forever. `index` is the position of the chunk last returned. */
export class QrLoop {
  #chunks: readonly Uint8Array[] = [];
  #next = 0;
  #index = -1;

  constructor(chunks: readonly Uint8Array[] = []) {
    this.reset(chunks);
  }

  get total(): number {
    return this.#chunks.length;
  }

  /** Index of the chunk last returned by next(), or -1 before the first call. */
  get index(): number {
    return this.#index;
  }

  reset(chunks: readonly Uint8Array[]): void {
    this.#chunks = chunks;
    this.#next = 0;
    this.#index = -1;
  }

  /** Returns undefined only when there are no chunks. */
  next(): Uint8Array | undefined {
    if (this.#chunks.length === 0) return undefined;
    this.#index = this.#next;
    this.#next = (this.#next + 1) % this.#chunks.length;
    return this.#chunks[this.#index];
  }
}

export interface SyncProgress {
  bundleId: string;
  seen: number;
  total: number;
  complete: boolean;
}

/** Counts distinct parts of the current bundle. A new bundleId resets it. */
export class ChunkTracker {
  #bundleId = '';
  #total = 0;
  #seen = new Set<number>();

  /** Repeats and out-of-range parts are ignored. Returns the progress after this part. */
  add(bundleId: string, i: number, n: number): SyncProgress {
    const valid = Number.isInteger(i) && Number.isInteger(n) && n > 0 && i >= 0 && i < n;
    if (valid && bundleId !== this.#bundleId) {
      this.#bundleId = bundleId;
      this.#total = n;
      this.#seen = new Set();
    }
    if (valid && bundleId === this.#bundleId && n === this.#total) this.#seen.add(i);
    return this.progress;
  }

  get progress(): SyncProgress {
    const seen = this.#seen.size;
    return {
      bundleId: this.#bundleId,
      seen,
      total: this.#total,
      complete: this.#total > 0 && seen === this.#total
    };
  }

  has(i: number): boolean {
    return this.#seen.has(i);
  }

  reset(): void {
    this.#bundleId = '';
    this.#total = 0;
    this.#seen = new Set();
  }
}

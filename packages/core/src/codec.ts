import { sealedSize, seal, type Circle } from './envelope';
import { newBundleId } from './ids';
import { validateOpShape, type Op } from './ops';
import type { Vv } from './replica';
import { KIND_RESPONSE, BUNDLE_ID_HEX_LENGTH } from './wire';

export class BudgetTooSmall extends Error {
  constructor(readonly budget: number) {
    super(`One op does not fit in a ${String(budget)} byte packet.`);
    this.name = 'BudgetTooSmall';
  }
}

export interface RequestBody {
  sender: string;
  vv: Vv;
  sentAt: number;
}

export interface ChunkBody {
  bundleId: string;
  index: number;
  total: number;
  ops: Op[];
  /** Entries that were not valid ops. They are dropped here. */
  dropped: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const DEVICE_RE = /^[0-9a-f]{8}$/;
const nat = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

const opTuple = (o: Op): unknown[] => [o.dev, o.seq, o.wall, o.counter, o.c, o.k, o.f, o.v];

export function encodeRequest(sender: string, vv: Vv, sentAt: number): Uint8Array {
  const pairs = Object.keys(vv)
    .sort()
    .map((dev) => [dev, vv[dev]]);
  return encoder.encode(JSON.stringify([sender, pairs, sentAt]));
}

export function encodeResponse(
  bundleId: string,
  index: number,
  total: number,
  ops: readonly Op[]
): Uint8Array {
  return encoder.encode(JSON.stringify({ b: bundleId, i: index, n: total, o: ops.map(opTuple) }));
}

function parse(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(decoder.decode(bytes));
  } catch {
    return undefined;
  }
}

/** Null when the body is not a request. Never throws. */
export function decodeRequest(bytes: Uint8Array): RequestBody | null {
  const j = parse(bytes);
  if (!Array.isArray(j) || j.length !== 3) return null;
  const [sender, pairs, sentAt] = j as unknown[];
  if (typeof sender !== 'string' || !DEVICE_RE.test(sender)) return null;
  if (!Array.isArray(pairs) || !nat(sentAt)) return null;
  const vv: Vv = {};
  for (const p of pairs as unknown[]) {
    if (!Array.isArray(p) || p.length !== 2) return null;
    const [dev, seq] = p as unknown[];
    if (typeof dev !== 'string' || !DEVICE_RE.test(dev) || !nat(seq)) return null;
    vv[dev] = seq;
  }
  return { sender, vv, sentAt };
}

/** Null when the body is not a response chunk. Never throws. */
export function decodeResponse(bytes: Uint8Array): ChunkBody | null {
  const j = parse(bytes);
  if (typeof j !== 'object' || j === null || Array.isArray(j)) return null;
  const { b, i, n, o } = j as Record<string, unknown>;
  if (typeof b !== 'string' || b.length !== BUNDLE_ID_HEX_LENGTH || !/^[0-9a-f]+$/.test(b)) {
    return null;
  }
  if (!nat(i) || !nat(n) || n < 1 || i >= n || !Array.isArray(o)) return null;
  const ops: Op[] = [];
  let dropped = 0;
  for (const t of o as unknown[]) {
    const r = Array.isArray(t) && t.length === 8 ? validateOpShape(tupleToObject(t)) : null;
    if (r?.ok) ops.push(r.op);
    else dropped++;
  }
  return { bundleId: b, index: i, total: n, ops, dropped };
}

function tupleToObject(t: unknown[]): Record<string, unknown> {
  const [dev, seq, wall, counter, c, k, f, v] = t;
  return { dev, seq, wall, counter, c, k, f, v };
}

const byDevSeq = (a: Op, b: Op): number => (a.dev < b.dev ? -1 : a.dev > b.dev ? 1 : a.seq - b.seq);

/**
 * Cuts ops (sorted by dev, then seq) into sealed response chunks, each at most `budget` bytes.
 * Every chunk carries the same bundleId and total. An empty list gives one empty chunk.
 * Throws BudgetTooSmall when one op alone does not fit.
 * shortcut: binary search per chunk assumes size grows with the op count; a final size check
 * shrinks the target and retries when compression breaks that. Fine for bundles of thousands of ops.
 */
export async function chunkOps(
  circle: Circle,
  ops: readonly Op[],
  budget: number,
  bundleId: string = newBundleId()
): Promise<Uint8Array[]> {
  if (!Number.isFinite(budget)) throw new BudgetTooSmall(budget);
  const sorted = [...ops].sort(byDevSeq);
  // Digits of the index and total vary, so size groups with a worst-case placeholder.
  const sizeOf = (group: readonly Op[], total: number): Promise<number> =>
    sealedSize(encodeResponse(bundleId, total - 1, total, group));

  for (let target = budget; target >= 0; target--) {
    const groups: Op[][] = [];
    let at = 0;
    while (at < sorted.length) {
      const rest = sorted.length - at;
      let lo = 0;
      let hi = rest;
      // Largest prefix that fits, using a total wide enough for any count.
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        const fits = (await sizeOf(sorted.slice(at, at + mid), sorted.length + 1)) <= target;
        if (fits) lo = mid;
        else hi = mid - 1;
      }
      if (lo === 0) throw new BudgetTooSmall(budget);
      groups.push(sorted.slice(at, at + lo));
      at += lo;
    }
    if (groups.length === 0) groups.push([]);
    const out: Uint8Array[] = [];
    for (let i = 0; i < groups.length; i++) {
      out.push(
        await seal(circle, KIND_RESPONSE, encodeResponse(bundleId, i, groups.length, groups[i]))
      );
    }
    if (out.every((c) => c.length <= budget)) return out;
  }
  throw new BudgetTooSmall(budget);
}

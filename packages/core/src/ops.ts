import { compareStamp, type Stamp } from './hlc';
import { DELETE_FIELD, ID_ALPHABET, MAX_OP_BYTES, NAME_PATTERN, RECORD_KEY_LENGTH } from './wire';

/** One field write (protocol section 2). Key order is the wire order. */
export interface Op {
  dev: string;
  seq: number;
  wall: number;
  counter: number;
  c: string;
  k: string;
  f: string;
  v: unknown;
}

export type OpShapeResult = { ok: true; op: Op } | { ok: false; reason: 'malformed' };

const DEVICE_RE = /^[0-9a-f]{8}$/;
const KEY_RE = new RegExp(`^[${ID_ALPHABET}]{${RECORD_KEY_LENGTH}}$`);
// Reserved collections take one leading `_` on top of the frozen name pattern.
const COLLECTION_RE = new RegExp(`^_?${NAME_PATTERN.source.slice(1, -1)}$`);
const MAX_JSON_DEPTH = 8;
const encoder = new TextEncoder();

/** Unique id of an op: `dev:seq`. */
export const opId = (op: { dev: string; seq: number }): string => `${op.dev}:${op.seq}`;

export const opStamp = (op: Op): Stamp => ({ wall: op.wall, counter: op.counter, dev: op.dev });

/** Greater stamp wins; the device id breaks every tie. */
export const compareOps = (a: Op, b: Op): number => compareStamp(a, b);

/** JSON size in UTF-8 bytes; Infinity when the value cannot be serialised. */
export function opJsonSize(op: Op): number {
  try {
    const json = JSON.stringify({
      dev: op.dev,
      seq: op.seq,
      wall: op.wall,
      counter: op.counter,
      c: op.c,
      k: op.k,
      f: op.f,
      v: op.v
    });
    return json === undefined ? Infinity : encoder.encode(json).length;
  } catch {
    return Infinity;
  }
}

const isNat = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

// Plain JSON only, so a value survives a wire round trip unchanged.
function isJson(v: unknown, depth = 0): boolean {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (depth >= MAX_JSON_DEPTH) return false;
  if (Array.isArray(v)) return v.every((x) => isJson(x, depth + 1));
  if (typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) return false;
  return Object.values(v as Record<string, unknown>).every((x) => isJson(x, depth + 1));
}

export const isCollectionName = (s: unknown): s is string =>
  typeof s === 'string' && COLLECTION_RE.test(s);
export const isRecordKey = (s: unknown): s is string => typeof s === 'string' && KEY_RE.test(s);

/** Never throws. Returns a fresh Op built from known fields only; extras are dropped. */
export function validateOpShape(input: unknown): OpShapeResult {
  const bad = { ok: false, reason: 'malformed' } as const;
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return bad;
  const o = input as Record<string, unknown>;
  const { dev, seq, wall, counter, c, k, f, v } = o;
  if (typeof dev !== 'string' || !DEVICE_RE.test(dev)) return bad;
  if (!isNat(seq) || seq < 1 || !isNat(wall) || !isNat(counter)) return bad;
  if (!isCollectionName(c) || !isRecordKey(k) || typeof f !== 'string') return bad;
  // Only `$del` may start with `$`, and it carries a boolean.
  if (f === DELETE_FIELD) {
    if (typeof v !== 'boolean') return bad;
  } else if (!NAME_PATTERN.test(f)) return bad;
  if (!isJson(v)) return bad;
  const op: Op = { dev, seq, wall, counter, c, k, f, v };
  if (opJsonSize(op) > MAX_OP_BYTES) return bad;
  return { ok: true, op };
}

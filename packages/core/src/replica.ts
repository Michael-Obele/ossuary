import { compareStamp, type Clock, type Stamp } from './hlc';
import {
  isCollectionName,
  isRecordKey,
  opJsonSize,
  opStamp,
  validateOpShape,
  type Op
} from './ops';
import { checkField, isLateField, type Collections } from './schema';
import type { FieldEntry, StoragePort } from './store';
import { DELETE_FIELD, MAX_OP_BYTES } from './wire';

/** A local write was larger than MAX_OP_BYTES. */
export class OpTooLarge extends Error {
  override readonly name = 'OpTooLarge';
}
/** A local write named something invalid or failed its schema. */
export class SchemaError extends Error {
  override readonly name = 'SchemaError';
}
/** A second write to a field of an immutable collection. */
export class ImmutableError extends Error {
  override readonly name = 'ImmutableError';
}

/** deviceId to the highest seq held contiguously from 1. */
export type Vv = Record<string, number>;

export interface ApplyReport {
  applied: number;
  duplicate: number;
  rejected: { 'clock-drift': number; schema: number; malformed: number };
  driftDevices: string[];
  byCollection: Record<string, number>;
}

export interface RecordView {
  key: string;
  fields: Record<string, unknown>;
  stamps: Record<string, Stamp>;
}

export interface RebuildReport {
  /** Field entries the log produces. */
  fields: number;
  /** Entries that were missing or wrong in the store and are now fixed. */
  repaired: number;
}

export interface ReplicaOptions {
  store: StoragePort;
  deviceId: string;
  clock: Clock;
  collections?: Collections;
}

const META_SEQ = 'seq';
const META_DIRTY = 'dirty';
const META_COLS = 'cols';
const META_VV = 'vv';

const encoder = new TextEncoder();

/** Key-sorted JSON, so equal values always give equal text. */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canon(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}

/**
 * Greater stamp wins. An equal stamp (only a hostile or buggy device can make one)
 * falls back to the value text, so the result still never depends on arrival order.
 */
function wins(incoming: FieldEntry, current: FieldEntry | undefined): boolean {
  if (!current) return true;
  const cmp = compareStamp(incoming.stamp, current.stamp);
  if (cmp !== 0) return cmp > 0;
  return canon(incoming.value) > canon(current.value);
}

const sameEntry = (a: FieldEntry, b: FieldEntry): boolean =>
  compareStamp(a.stamp, b.stamp) === 0 && canon(a.value) === canon(b.value);

const nat = (x: unknown): number =>
  Number.isSafeInteger(x) && (x as number) > 0 ? (x as number) : 0;

export class Replica {
  private readonly store: StoragePort;
  readonly deviceId: string;
  private readonly clock: Clock;
  private readonly collections?: Collections;
  private tail: Promise<unknown> = Promise.resolve();
  private ready = false;
  private lastSeq = 0;
  private cols = new Set<string>();

  constructor(opts: ReplicaOptions) {
    this.store = opts.store;
    this.deviceId = opts.deviceId;
    this.clock = opts.clock;
    this.collections = opts.collections;
  }

  // --- public API -------------------------------------------------------

  /** One field write. Throws OpTooLarge, SchemaError or ImmutableError: the caller made the mistake. */
  write(c: string, k: string, f: string, v: unknown): Promise<Op> {
    return this.run(async () => (await this.commitLocal(c, k, [[f, v]]))[0]);
  }

  /** Every field with one stamp and consecutive seqs; nothing is written if any field is bad. */
  writeRecord(c: string, k: string, fields: Record<string, unknown>): Promise<Op[]> {
    return this.run(() => this.commitLocal(c, k, Object.entries(fields)));
  }

  remove(c: string, k: string): Promise<Op> {
    return this.write(c, k, DELETE_FIELD, true);
  }

  restore(c: string, k: string): Promise<Op> {
    return this.write(c, k, DELETE_FIELD, false);
  }

  /** Never throws because of what `ops` contains. */
  apply(ops: unknown): Promise<ApplyReport> {
    return this.run(() => this.applyOps(ops));
  }

  /** Live records of one collection, sorted by key. A deleted record is left out. */
  records(c: string): Promise<RecordView[]> {
    return this.run(async () => {
      const byKey = new Map<string, Map<string, FieldEntry>>();
      for (const row of await this.store.fieldsOf(c)) {
        let m = byKey.get(row.k);
        if (!m) byKey.set(row.k, (m = new Map<string, FieldEntry>()));
        m.set(row.f, { stamp: row.stamp, value: row.value });
      }
      const out: RecordView[] = [];
      for (const key of [...byKey.keys()].sort()) {
        const m = byKey.get(key)!;
        // Deleted until a later $del=false. An older or newer plain write does not revive it.
        if (m.get(DELETE_FIELD)?.value === true) continue;
        const view: RecordView = { key, fields: {}, stamps: {} };
        for (const [f, e] of m) {
          if (f === DELETE_FIELD) continue;
          view.fields[f] = e.value;
          view.stamps[f] = e.stamp;
        }
        if (Object.keys(view.fields).length > 0) out.push(view);
      }
      return out;
    });
  }

  /** Highest contiguous seq per device. Devices with no seq 1 are left out. */
  versionVector(): Promise<Vv> {
    return this.run(() => this.computeVv());
  }

  /** Stored ops above the given vector, sorted by dev then seq. A bad vector counts as empty. */
  opsSince(vv: unknown): Promise<Op[]> {
    return this.run(async () => {
      const have = typeof vv === 'object' && vv !== null && !Array.isArray(vv) ? vv : {};
      const out: Op[] = [];
      for (const dev of await this.store.devices()) {
        const n = Object.hasOwn(have, dev) ? nat((have as Record<string, unknown>)[dev]) : 0;
        out.push(...(await this.store.opsForDevice(dev, n + 1)));
      }
      return out;
    });
  }

  /** Replays the log into the fields store. Changes nothing on a consistent store. */
  rebuild(): Promise<RebuildReport> {
    return this.run(() => this.rebuildFromLog());
  }

  /** SHA-256 hex of every field entry, sorted by c/k/f. */
  digest(): Promise<string> {
    return this.run(async () => {
      const rows: { id: string; row: unknown[] }[] = [];
      for (const c of [...this.cols]) {
        for (const r of await this.store.fieldsOf(c)) {
          rows.push({
            id: `${r.c}/${r.k}/${r.f}`,
            row: [`${r.c}/${r.k}/${r.f}`, r.stamp.wall, r.stamp.counter, r.stamp.dev, r.value]
          });
        }
      }
      rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      const bytes = encoder.encode(canon(rows.map((r) => r.row)));
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('');
    });
  }

  // --- internals --------------------------------------------------------

  /** One call at a time, so seq, clock and read-then-write merges never interleave. */
  private run<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.tail.then(async () => {
      await this.init();
      return fn();
    });
    this.tail = next.catch(() => undefined);
    return next;
  }

  private async init(): Promise<void> {
    if (this.ready) return;
    let seq = nat(await this.store.getMeta(META_SEQ));
    // An op stored just before a crash may be ahead of the saved counter.
    while (await this.store.getOp(this.deviceId, seq + 1)) seq++;
    this.lastSeq = seq;
    const cols = await this.store.getMeta(META_COLS);
    this.cols = new Set(Array.isArray(cols) ? cols.filter((x) => typeof x === 'string') : []);
    this.ready = true;
    if ((await this.store.getMeta(META_DIRTY)) === true) await this.rebuildFromLog();
  }

  /** Known means the schema table (if any) names it. Without a table everything is viewed. */
  private isViewed(c: string, f: string): boolean {
    const cols = this.collections;
    if (!cols) return true;
    if (!Object.hasOwn(cols, c)) return false;
    return f === DELETE_FIELD || Object.hasOwn(cols[c].fields, f);
  }

  /** The only place materialised fields are written, besides rebuildFromLog. */
  private async merge(op: Op): Promise<void> {
    if (!this.isViewed(op.c, op.f)) return;
    const incoming: FieldEntry = { stamp: opStamp(op), value: op.v };
    const current = await this.store.getField(op.c, op.k, op.f);
    if (wins(incoming, current)) await this.store.putField(op.c, op.k, op.f, incoming);
    this.cols.add(op.c);
  }

  private async flushCols(): Promise<void> {
    await this.store.putMeta(META_COLS, [...this.cols].sort());
  }

  private async applyOps(input: unknown, local = false): Promise<ApplyReport> {
    const report: ApplyReport = {
      applied: 0,
      duplicate: 0,
      rejected: { 'clock-drift': 0, schema: 0, malformed: 0 },
      driftDevices: [],
      byCollection: {}
    };
    if (!Array.isArray(input)) {
      report.rejected.malformed = 1;
      return report;
    }
    if (input.length === 0) return report;
    const drift = new Set<string>();
    // Set before the first write and cleared after the last, so a crash in between is noticed.
    await this.store.putMeta(META_DIRTY, true);
    for (const item of input as unknown[]) {
      const shape = validateOpShape(item);
      if (!shape.ok) {
        report.rejected.malformed++;
        continue;
      }
      const op = shape.op;
      if (await this.store.getOp(op.dev, op.seq)) {
        report.duplicate++;
        continue;
      }
      if (!checkField(this.collections ?? {}, op.c, op.f, op.v).ok) {
        report.rejected.schema++;
        continue;
      }
      // Own fresh ops already ticked the clock; only remote ops go through the drift guard.
      const seen = local
        ? ({ ok: true } as const)
        : await this.clock.receive({ wall: op.wall, counter: op.counter });
      if (!seen.ok) {
        report.rejected['clock-drift']++;
        drift.add(op.dev);
        continue;
      }
      // Log first, then fields (invariant: a stored op may lack a field, never the reverse).
      if (!(await this.store.addOp(op))) {
        report.duplicate++;
        continue;
      }
      await this.merge(op);
      if (op.dev === this.deviceId && op.seq > this.lastSeq) this.lastSeq = op.seq;
      report.applied++;
      report.byCollection[op.c] = (report.byCollection[op.c] ?? 0) + 1;
    }
    await this.flushCols();
    await this.store.putMeta(META_DIRTY, false);
    report.driftDevices = [...drift].sort();
    return report;
  }

  private async commitLocal(c: string, k: string, entries: [string, unknown][]): Promise<Op[]> {
    if (entries.length === 0) return [];
    if (!isCollectionName(c)) throw new SchemaError(`Bad collection name: ${String(c)}`);
    if (!isRecordKey(k)) throw new SchemaError('Bad record key');
    const stamp = await this.clock.tick();
    const ops: Op[] = entries.map(([f, v], i) => ({
      dev: this.deviceId,
      seq: this.lastSeq + 1 + i,
      wall: stamp.wall,
      counter: stamp.counter,
      c,
      k,
      f,
      v
    }));
    // Check every field before writing any, so a bad field leaves no half record.
    const immutable =
      this.collections && Object.hasOwn(this.collections, c)
        ? this.collections[c].immutable
        : false;
    for (const op of ops) {
      const size = opJsonSize(op);
      if (size === Infinity) throw new SchemaError(`${op.f}: value cannot be stored`);
      if (size > MAX_OP_BYTES) throw new OpTooLarge(`${op.f}: ${size} bytes`);
      if (!validateOpShape(op).ok) throw new SchemaError(`${op.f}: invalid field or value`);
      const res = checkField(this.collections ?? {}, c, op.f, op.v);
      if (!res.ok) throw new SchemaError(`${op.f}: ${res.message}`);
      if (immutable && !isLateField(op.f) && (await this.store.getField(c, k, op.f))) {
        throw new ImmutableError(`${c}.${op.f} is written once`);
      }
    }
    // Local writes go through the same apply path as remote ops (invariant 2).
    const report = await this.applyOps(ops, true);
    if (report.applied !== ops.length) throw new SchemaError('Write was not applied');
    await this.store.putMeta(META_SEQ, this.lastSeq);
    return ops;
  }

  private async computeVv(): Promise<Vv> {
    const cached = await this.store.getMeta(META_VV);
    const prev: Record<string, unknown> =
      typeof cached === 'object' && cached !== null && !Array.isArray(cached)
        ? (cached as Record<string, unknown>)
        : {};
    const vv: Vv = {};
    let changed = false;
    for (const dev of await this.store.devices()) {
      let n = Object.hasOwn(prev, dev) ? nat(prev[dev]) : 0;
      // A cached value whose last op is gone (store was wiped) is not trusted.
      if (n > 0 && !(await this.store.getOp(dev, n))) n = 0;
      while (await this.store.getOp(dev, n + 1)) n++;
      if (n > 0) vv[dev] = n;
      if (n !== nat(prev[dev])) changed = true;
    }
    if (changed || Object.keys(prev).length !== Object.keys(vv).length) {
      await this.store.putMeta(META_VV, vv);
    }
    return vv;
  }

  private async rebuildFromLog(): Promise<RebuildReport> {
    const best = new Map<string, { c: string; k: string; f: string; entry: FieldEntry }>();
    for (const dev of await this.store.devices()) {
      for (const op of await this.store.opsForDevice(dev, 1)) {
        const parsed = validateOpShape(op);
        if (!parsed.ok) continue;
        const o = parsed.op;
        if (!this.isViewed(o.c, o.f) || !checkField(this.collections ?? {}, o.c, o.f, o.v).ok) {
          continue;
        }
        const entry: FieldEntry = { stamp: opStamp(o), value: o.v };
        const id = `${o.c}\0${o.k}\0${o.f}`;
        if (wins(entry, best.get(id)?.entry)) best.set(id, { c: o.c, k: o.k, f: o.f, entry });
      }
    }
    let repaired = 0;
    const cols = new Set<string>();
    for (const { c, k, f, entry } of best.values()) {
      cols.add(c);
      const have = await this.store.getField(c, k, f);
      if (!have || !sameEntry(have, entry)) {
        await this.store.putField(c, k, f, entry);
        repaired++;
      }
    }
    // shortcut: StoragePort cannot delete a field row, so a stale row outside the log stays; upgrade by adding a delete to the port.
    this.cols = cols;
    await this.flushCols();
    await this.store.putMeta(META_DIRTY, false);
    return { fields: best.size, repaired };
  }
}

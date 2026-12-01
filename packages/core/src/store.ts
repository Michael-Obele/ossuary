import type { Stamp } from './hlc';
import type { Op } from './ops';

/** The winning write for one field. */
export interface FieldEntry {
  stamp: Stamp;
  value: unknown;
}

export interface FieldRow extends FieldEntry {
  c: string;
  k: string;
  f: string;
}

/** The only persistence dependency of core (docs/architecture.md section 3). */
export interface StoragePort {
  /** Store by `dev:seq`. False when it already existed; the stored op is not replaced. */
  addOp(op: Op): Promise<boolean>;
  getOp(dev: string, seq: number): Promise<Op | undefined>;
  /** Ops of one device with `seq >= fromSeq`, ascending by seq. */
  opsForDevice(dev: string, fromSeq: number): Promise<Op[]>;
  /** Every device that has at least one stored op, sorted. */
  devices(): Promise<string[]>;
  getField(c: string, k: string, f: string): Promise<FieldEntry | undefined>;
  putField(c: string, k: string, f: string, entry: FieldEntry): Promise<void>;
  fieldsOf(c: string): Promise<FieldRow[]>;
  getMeta(key: string): Promise<unknown>;
  putMeta(key: string, value: unknown): Promise<void>;
  /** Leave the circle: drops ops, fields and meta. */
  clearAll(): Promise<void>;
}

// Copies in and out so callers cannot change stored data by accident.
const copy = <T>(x: T): T => structuredClone(x);
// Collection and field names cannot contain U+0000, so it is a safe separator.
const fieldId = (c: string, k: string, f: string): string => `${c}\0${k}\0${f}`;

export class MemoryStore implements StoragePort {
  private ops = new Map<string, Map<number, Op>>();
  private fields = new Map<string, FieldRow>();
  private meta = new Map<string, unknown>();

  addOp(op: Op): Promise<boolean> {
    let log = this.ops.get(op.dev);
    if (!log) this.ops.set(op.dev, (log = new Map<number, Op>()));
    if (log.has(op.seq)) return Promise.resolve(false);
    log.set(op.seq, copy(op));
    return Promise.resolve(true);
  }

  getOp(dev: string, seq: number): Promise<Op | undefined> {
    const op = this.ops.get(dev)?.get(seq);
    return Promise.resolve(op && copy(op));
  }

  opsForDevice(dev: string, fromSeq: number): Promise<Op[]> {
    const log = this.ops.get(dev);
    if (!log) return Promise.resolve([]);
    return Promise.resolve(
      [...log.values()]
        .filter((op) => op.seq >= fromSeq)
        .sort((a, b) => a.seq - b.seq)
        .map(copy)
    );
  }

  devices(): Promise<string[]> {
    return Promise.resolve([...this.ops.keys()].sort());
  }

  getField(c: string, k: string, f: string): Promise<FieldEntry | undefined> {
    const row = this.fields.get(fieldId(c, k, f));
    return Promise.resolve(row && copy({ stamp: row.stamp, value: row.value }));
  }

  putField(c: string, k: string, f: string, entry: FieldEntry): Promise<void> {
    this.fields.set(fieldId(c, k, f), copy({ c, k, f, stamp: entry.stamp, value: entry.value }));
    return Promise.resolve();
  }

  fieldsOf(c: string): Promise<FieldRow[]> {
    return Promise.resolve([...this.fields.values()].filter((r) => r.c === c).map(copy));
  }

  getMeta(key: string): Promise<unknown> {
    return Promise.resolve(copy(this.meta.get(key)));
  }

  putMeta(key: string, value: unknown): Promise<void> {
    this.meta.set(key, copy(value));
    return Promise.resolve();
  }

  clearAll(): Promise<void> {
    this.ops.clear();
    this.fields.clear();
    this.meta.clear();
    return Promise.resolve();
  }
}

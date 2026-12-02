import { createDB, IDBConstraintError } from 'svelte-idb';
import type { FieldEntry, FieldRow, Op, StoragePort } from '@ossuary/core';

// Collection and field names cannot contain U+0000, so it is a safe separator.
const fieldId = (c: string, k: string, f: string): string => `${c}\0${k}\0${f}`;

type OpRow = Op & { id: string };
type FieldDbRow = FieldRow & { id: string };
type MetaRow = { key: string; value: unknown };

/** Upper bound of a seq range. Seq is a counter, so this covers any real value. */
const MAX_SEQ = Number.MAX_SAFE_INTEGER;

function open(name: string) {
  return createDB({
    name,
    // 2 adds `byDevSeq`, so `opsForDevice` is a native range read instead of a device scan.
    version: 2,
    ssr: 'throw',
    stores: {
      ops: { keyPath: 'id', indexes: { byDevSeq: { keyPath: ['dev', 'seq'] } } },
      fields: { keyPath: 'id', indexes: { byCollection: { keyPath: 'c' } } },
      meta: { keyPath: 'key' }
    }
  });
}

function toOp(row: OpRow): Op {
  const { dev, seq, wall, counter, c, k, f, v } = row;
  return { dev, seq, wall, counter, c, k, f, v };
}

/**
 * StoragePort over IndexedDB. svelte-idb has no transactions or bulk writes, so
 * correctness rests on the log-first, idempotent write order in `Replica` (docs/architecture.md section 3).
 */
export class IdbStore implements StoragePort {
  readonly #db: ReturnType<typeof open>;

  constructor(name: string) {
    this.#db = open(name);
  }

  async addOp(op: Op): Promise<boolean> {
    const id = `${op.dev}:${op.seq}`;
    if (await this.#db.ops.get(id)) return false;
    try {
      await this.#db.ops.add({ id, ...op });
    } catch (e) {
      // A second tab may have stored it between the read and the add.
      if (e instanceof IDBConstraintError) return false;
      throw e;
    }
    return true;
  }

  async getOp(dev: string, seq: number): Promise<Op | undefined> {
    const row = (await this.#db.ops.get(`${dev}:${seq}`)) as OpRow | undefined;
    return row && toOp(row);
  }

  async opsForDevice(dev: string, fromSeq: number): Promise<Op[]> {
    // The compound index is ordered by dev then seq, so this range already comes back sorted.
    const rows = (await this.#db.ops
      .where('byDevSeq')
      .between([dev, fromSeq], [dev, MAX_SEQ])
      .toArray()) as unknown as OpRow[];
    return rows.map(toOp);
  }

  async devices(): Promise<string[]> {
    const rows = (await this.#db.ops.getAll()) as unknown as OpRow[];
    return [...new Set(rows.map((r) => r.dev))].sort();
  }

  async getField(c: string, k: string, f: string): Promise<FieldEntry | undefined> {
    const row = (await this.#db.fields.get(fieldId(c, k, f))) as FieldDbRow | undefined;
    return row && { stamp: row.stamp, value: row.value };
  }

  async putField(c: string, k: string, f: string, entry: FieldEntry): Promise<void> {
    await this.#db.fields.put({
      id: fieldId(c, k, f),
      c,
      k,
      f,
      stamp: entry.stamp,
      value: entry.value
    });
  }

  async fieldsOf(c: string): Promise<FieldRow[]> {
    const rows = (await this.#db.fields.getAllFromIndex(
      'byCollection',
      c
    )) as unknown as FieldDbRow[];
    return rows.map(({ c, k, f, stamp, value }) => ({ c, k, f, stamp, value }));
  }

  async getMeta(key: string): Promise<unknown> {
    return ((await this.#db.meta.get(key)) as MetaRow | undefined)?.value;
  }

  async putMeta(key: string, value: unknown): Promise<void> {
    await this.#db.meta.put({ key, value });
  }

  async clearAll(): Promise<void> {
    await this.#db.ops.clear();
    await this.#db.fields.clear();
    await this.#db.meta.clear();
  }

  /** Closes the connection. Tests use this before reopening the same database. */
  close(): Promise<void> {
    return this.#db.close();
  }
}

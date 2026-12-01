import type { FieldEntry, Op, StoragePort } from '@ossuary/core';

/** Makes (or reopens, for the same name) a store. A reopened store must see earlier data. */
export type StoreFactory = (name: string) => StoragePort | Promise<StoragePort>;
export interface ContractCase {
  name: string;
  run: (make: StoreFactory) => Promise<void>;
}

// No test framework here: the same cases run under bun:test and in a browser page.
function same(a: unknown, b: unknown, what: string): void {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  if (x !== y) throw new Error(`${what}: expected ${y}, got ${x}`);
}

const op = (dev: string, seq: number, v: unknown = 'x'): Op => ({
  dev,
  seq,
  wall: 1,
  counter: 0,
  c: 'patient',
  k: '0123456789ab',
  f: 'name',
  v
});
const entry = (value: unknown, wall = 1): FieldEntry => ({
  stamp: { wall, counter: 0, dev: 'aaaaaaaa' },
  value
});
let n = 0;
const fresh = (make: StoreFactory) => make(`contract-${Date.now()}-${n++}`);

export const storeContract: ContractCase[] = [
  {
    name: 'addOp stores once and does not replace',
    run: async (make) => {
      const s = await fresh(make);
      same(await s.addOp(op('bbbbbbbb', 2)), true, 'first add');
      same(await s.addOp(op('bbbbbbbb', 2, 'other')), false, 'second add');
      same((await s.getOp('bbbbbbbb', 2))?.v, 'x', 'kept value');
      same(await s.getOp('bbbbbbbb', 9), undefined, 'missing op');
    }
  },
  {
    name: 'getOp returns the op without storage extras',
    run: async (make) => {
      const s = await fresh(make);
      await s.addOp(op('aaaaaaaa', 1, { a: [1, 'two', null] }));
      same(await s.getOp('aaaaaaaa', 1), op('aaaaaaaa', 1, { a: [1, 'two', null] }), 'op');
    }
  },
  {
    name: 'opsForDevice is ascending and honours fromSeq',
    run: async (make) => {
      const s = await fresh(make);
      for (const seq of [3, 1, 2]) await s.addOp(op('bbbbbbbb', seq));
      await s.addOp(op('aaaaaaaa', 1));
      same(
        (await s.opsForDevice('bbbbbbbb', 1)).map((o) => o.seq),
        [1, 2, 3],
        'from 1'
      );
      same(
        (await s.opsForDevice('bbbbbbbb', 3)).map((o) => o.seq),
        [3],
        'from 3'
      );
      same(await s.opsForDevice('bbbbbbbb', 4), [], 'past the end');
      same(await s.opsForDevice('cccccccc', 1), [], 'unknown device');
    }
  },
  {
    name: 'devices lists each device once, sorted',
    run: async (make) => {
      const s = await fresh(make);
      same(await s.devices(), [], 'empty');
      await s.addOp(op('bbbbbbbb', 1));
      await s.addOp(op('bbbbbbbb', 2));
      await s.addOp(op('aaaaaaaa', 1));
      same(await s.devices(), ['aaaaaaaa', 'bbbbbbbb'], 'devices');
    }
  },
  {
    name: 'fields: put replaces, get and fieldsOf by collection',
    run: async (make) => {
      const s = await fresh(make);
      await s.putField('patient', 'k1', 'name', entry('a'));
      await s.putField('patient', 'k1', 'name', entry('b', 2));
      await s.putField('patient', 'k2', 'name', entry('c'));
      await s.putField('visit', 'k1', 'at', entry('d'));
      same(await s.getField('patient', 'k1', 'name'), entry('b', 2), 'replaced');
      same(await s.getField('patient', 'k1', 'nope'), undefined, 'missing field');
      const rows = (await s.fieldsOf('patient')).sort((a, b) => (a.k < b.k ? -1 : 1));
      same(
        rows.map((r) => [r.c, r.k, r.f, r.value]),
        [
          ['patient', 'k1', 'name', 'b'],
          ['patient', 'k2', 'name', 'c']
        ],
        'rows'
      );
      same(await s.fieldsOf('nothing'), [], 'unknown collection');
    }
  },
  {
    name: 'meta keeps any JSON value and overwrites',
    run: async (make) => {
      const s = await fresh(make);
      same(await s.getMeta('x'), undefined, 'missing');
      await s.putMeta('x', { n: 1, list: [true, null] });
      same(await s.getMeta('x'), { n: 1, list: [true, null] }, 'object');
      await s.putMeta('x', false);
      same(await s.getMeta('x'), false, 'false is kept');
    }
  },
  {
    name: 'clearAll drops ops, fields and meta',
    run: async (make) => {
      const s = await fresh(make);
      await s.addOp(op('aaaaaaaa', 1));
      await s.putField('patient', 'k', 'name', entry('a'));
      await s.putMeta('m', 1);
      await s.clearAll();
      same(await s.devices(), [], 'devices');
      same(await s.fieldsOf('patient'), [], 'fields');
      same(await s.getMeta('m'), undefined, 'meta');
      same(await s.addOp(op('aaaaaaaa', 1)), true, 'usable after clear');
    }
  },
  {
    name: 'reopening the same name returns the same ops, fields and meta',
    run: async (make) => {
      const name = `reopen-${Date.now()}-${n++}`;
      const a = await make(name);
      await a.addOp(op('aaaaaaaa', 1));
      await a.putField('patient', 'k', 'name', entry('a'));
      await a.putMeta('m', [1, 2]);
      await (a as { close?: () => Promise<void> }).close?.();
      const b = await make(name);
      same((await b.getOp('aaaaaaaa', 1))?.v, 'x', 'op');
      same(await b.getField('patient', 'k', 'name'), entry('a'), 'field');
      same(await b.getMeta('m'), [1, 2], 'meta');
    }
  }
];

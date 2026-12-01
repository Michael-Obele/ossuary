import { describe, expect, test } from 'bun:test';
import * as fc from 'fast-check';
import * as v from 'valibot';
import { Clock } from '../src/hlc';
import { ImmutableError, OpTooLarge, Replica, SchemaError } from '../src/replica';
import { defineCollections } from '../src/schema';
import { MemoryStore } from '../src/store';
import type { Op } from '../src/ops';

const cols = defineCollections({
  patient: { fields: { name: v.string(), age: v.number() } },
  visit: { fields: { temp: v.number(), voided: v.boolean() }, immutable: true }
});
const K1 = '0123456789ab';
const K2 = 'abcdefghjkmn';

async function make(dev: string, store = new MemoryStore(), now = () => 1000) {
  const clock = await Clock.create({ dev, now });
  return new Replica({ store, deviceId: dev, clock, collections: cols });
}
const fails = async (p: Promise<unknown>): Promise<unknown> => {
  try {
    await p;
  } catch (e) {
    return e;
  }
  return undefined;
};
const op = (o: Partial<Op>): Op => ({
  dev: 'aaaaaaaa',
  seq: 1,
  wall: 10,
  counter: 0,
  c: 'patient',
  k: K1,
  f: 'name',
  v: 'x',
  ...o
});

describe('local writes', () => {
  test('write numbers seq and persists it across a restart', async () => {
    const store = new MemoryStore();
    const r = await make('aaaaaaaa', store);
    expect((await r.write('patient', K1, 'name', 'A')).seq).toBe(1);
    expect((await r.write('patient', K1, 'age', 3)).seq).toBe(2);
    const r2 = await make('aaaaaaaa', store);
    expect((await r2.write('patient', K1, 'age', 4)).seq).toBe(3);
  });

  test('writeRecord is all or nothing and shares one stamp', async () => {
    const r = await make('aaaaaaaa');
    expect(await fails(r.writeRecord('patient', K1, { name: 'A', age: 'x' }))).toBeInstanceOf(
      SchemaError
    );
    expect(await r.versionVector()).toEqual({});
    const ops = await r.writeRecord('patient', K1, { name: 'A', age: 3 });
    expect(ops.map((o) => o.seq)).toEqual([1, 2]);
    expect(new Set(ops.map((o) => `${o.wall}:${o.counter}`)).size).toBe(1);
  });

  test('too large, bad key and immutable errors', async () => {
    const r = await make('aaaaaaaa');
    expect(await fails(r.write('patient', K1, 'name', 'x'.repeat(400)))).toBeInstanceOf(OpTooLarge);
    expect(await fails(r.write('patient', 'BAD', 'name', 'x'))).toBeInstanceOf(SchemaError);
    await r.write('visit', K1, 'temp', 37);
    expect(await fails(r.write('visit', K1, 'temp', 38))).toBeInstanceOf(ImmutableError);
    await r.write('visit', K1, 'voided', true);
  });

  test('remove hides, restore shows', async () => {
    const r = await make('aaaaaaaa');
    await r.writeRecord('patient', K1, { name: 'A' });
    await r.remove('patient', K1);
    expect(await r.records('patient')).toEqual([]);
    await r.restore('patient', K1);
    expect((await r.records('patient'))[0].fields).toEqual({ name: 'A' });
  });
});

describe('apply', () => {
  test('reports counts and never throws on junk', async () => {
    const r = await make('bbbbbbbb');
    const rep = await r.apply([
      op({}),
      op({}),
      op({ seq: 2, v: 5 }),
      op({ seq: 3, wall: 1000 + 2 * 86_400_000 }),
      { nope: 1 },
      null,
      'x',
      op({ seq: 4, c: 'other', f: 'z' })
    ]);
    expect(rep.applied).toBe(2);
    expect(rep.duplicate).toBe(1);
    expect(rep.rejected).toEqual({ 'clock-drift': 1, schema: 1, malformed: 3 });
    expect(rep.driftDevices).toEqual(['aaaaaaaa']);
    expect(rep.byCollection).toEqual({ patient: 1, other: 1 });
    expect((await r.apply('junk')).rejected.malformed).toBe(1);
    expect(await r.records('other')).toEqual([]);
    expect(await r.opsSince({})).toHaveLength(2); // unknown-field op is logged
  });

  test('version vector stops at a gap and opsSince copes with bad vectors', async () => {
    const r = await make('bbbbbbbb');
    await r.apply([op({ seq: 1 }), op({ seq: 3 })]);
    expect(await r.versionVector()).toEqual({ aaaaaaaa: 1 });
    await r.apply([op({ seq: 2 })]);
    expect(await r.versionVector()).toEqual({ aaaaaaaa: 3 });
    expect(await r.opsSince({ aaaaaaaa: 1 })).toHaveLength(2);
    expect(await r.opsSince(null)).toHaveLength(3);
    expect(await r.opsSince({ aaaaaaaa: 'x', __proto__: 5 })).toHaveLength(3);
  });
});

const opArb = fc.record({
  dev: fc.constantFrom('aaaaaaaa', 'bbbbbbbb'),
  seq: fc.integer({ min: 1, max: 6 }),
  wall: fc.integer({ min: 1, max: 5 }),
  counter: fc.integer({ min: 0, max: 2 }),
  c: fc.constant('patient'),
  k: fc.constantFrom(K1, K2),
  f: fc.constantFrom('name', 'age', '$del'),
  v: fc.oneof(fc.string({ maxLength: 4 }), fc.integer({ min: 0, max: 9 }), fc.boolean())
});

describe('invariant 1 and rebuild', () => {
  test('any order, repeated, same digest; rebuild matches', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(opArb, { maxLength: 12 }), fc.nat(), async (raw, seed) => {
        // One id means one op: a device that reuses dev:seq for different content is out of scope.
        const ops = [...new Map(raw.map((o) => [`${o.dev}:${o.seq}`, o])).values()];
        const a = await make('cccccccc');
        const b = await make('dddddddd');
        const shuffled = [...ops]
          .sort((x, y) => ((x.seq * 31 + seed) % 7) - ((y.seq * 31 + seed) % 7))
          .reverse();
        await a.apply(ops);
        await b.apply(shuffled);
        await b.apply(shuffled);
        expect(await b.digest()).toBe(await a.digest());
        const store = new MemoryStore();
        const c = await make('eeeeeeee', store);
        await c.apply(ops);
        const before = await c.digest();
        expect((await c.rebuild()).repaired).toBe(0);
        expect(await c.digest()).toBe(before);
      }),
      { numRuns: 100 }
    );
  });

  test('rebuild repairs a crash between log and fields', async () => {
    const store = new MemoryStore();
    const r = await make('bbbbbbbb', store);
    await r.apply([op({})]);
    const good = await r.digest();
    await store.addOp(op({ seq: 2, wall: 20, v: 'new' }));
    await store.putMeta('dirty', true);
    const r2 = await make('bbbbbbbb', store); // start sees dirty and rebuilds
    expect((await r2.records('patient'))[0].fields.name).toBe('new');
    expect(await r2.digest()).not.toBe(good);
  });

  test('deleted record stays hidden even with a newer write', async () => {
    const r = await make('bbbbbbbb');
    await r.apply([op({ f: '$del', v: true }), op({ seq: 2, wall: 99 })]);
    expect(await r.records('patient')).toEqual([]);
  });
});

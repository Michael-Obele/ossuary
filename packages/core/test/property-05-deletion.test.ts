import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { compareOps } from '../src/ops';
import { KEYS, makeReplica, opSet, permute, RUNS, seedArb } from './support/sync-gen';

test('Property 5: a record is visible only when its newest $del is false or absent', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), seedArb, async (ops, seed) => {
      const r = await makeReplica();
      await r.apply(permute(ops, seed));
      const live = new Set((await r.records('patient')).map((x) => x.key));
      for (const k of KEYS) {
        const mine = ops.filter((o) => o.k === k);
        const dels = mine.filter((o) => o.f === '$del').sort(compareOps);
        const deleted = dels.length > 0 && dels[dels.length - 1].v === true;
        const hasField = mine.some((o) => o.f !== '$del');
        expect(live.has(k)).toBe(hasField && !deleted);
      }
    }),
    { numRuns: RUNS }
  );
});

test('Property 5: a write older than the deletion does not revive the record', async () => {
  await fc.assert(
    fc.asyncProperty(fc.string({ maxLength: 6 }), fc.boolean(), async (name, flip) => {
      const base = { c: 'patient', k: KEYS[0], counter: 0 };
      const write = { ...base, dev: 'aaaaaaaa', seq: 1, wall: 5, f: 'name', v: name };
      const del = { ...base, dev: 'bbbbbbbb', seq: 1, wall: 9, f: '$del', v: true };
      const r = await makeReplica();
      await r.apply(flip ? [del, write] : [write, del]);
      expect(await r.records('patient')).toEqual([]);
    }),
    { numRuns: RUNS }
  );
});

import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { compareOps, type Op } from '../src/ops';
import { KEYS, makeReplica, opSet, RUNS } from './support/sync-gen';

const twoWrites = fc
  .record({
    a: fc.record({
      wall: fc.integer({ min: 1, max: 20 }),
      counter: fc.integer({ min: 0, max: 2 })
    }),
    b: fc.record({
      wall: fc.integer({ min: 1, max: 20 }),
      counter: fc.integer({ min: 0, max: 2 })
    }),
    va: fc.string({ maxLength: 6 }),
    vb: fc.string({ maxLength: 6 }),
    flip: fc.boolean()
  })
  .map(({ a, b, va, vb, flip }) => {
    const base = { c: 'patient', k: KEYS[0], f: 'name' };
    const x: Op = { ...base, dev: 'aaaaaaaa', seq: 1, ...a, v: va };
    const y: Op = { ...base, dev: 'bbbbbbbb', seq: 1, ...b, v: vb };
    return { x, y, flip };
  });

test('Property 4: the greater stamp wins, in either arrival order', async () => {
  await fc.assert(
    fc.asyncProperty(twoWrites, async ({ x, y, flip }) => {
      const r = await makeReplica();
      await r.apply(flip ? [y, x] : [x, y]);
      const [rec] = await r.records('patient');
      // Different devices, so the stamps can never tie.
      const winner = compareOps(x, y) > 0 ? x : y;
      expect(compareOps(x, y)).not.toBe(0);
      expect(rec.fields.name).toBe(winner.v);
      expect(rec.stamps.name).toEqual({
        wall: winner.wall,
        counter: winner.counter,
        dev: winner.dev
      });
    }),
    { numRuns: RUNS }
  );
});

test('Property 4: two distinct ops in a generated set never share a stamp', () => {
  fc.assert(
    fc.property(opSet(), (ops) => {
      const seen = new Set(ops.map((o) => `${o.wall}:${o.counter}:${o.dev}`));
      // Same device and same stamp would need equal seq, which honest logs never repeat.
      const perDev = new Set(ops.map((o) => `${o.dev}:${o.wall}`));
      expect(seen.size).toBe(ops.length);
      expect(perDev.size).toBe(ops.length);
    }),
    { numRuns: RUNS }
  );
});

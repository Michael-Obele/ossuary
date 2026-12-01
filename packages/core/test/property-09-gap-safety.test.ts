import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { makeReplica, opSet, RUNS, seedArb } from './support/sync-gen';

const prefix = (have: Set<number>): number => {
  let n = 0;
  while (have.has(n + 1)) n++;
  return n;
};

test('Property 9: the vector stops at a missing seq and catches up when it arrives', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), seedArb, async (ops, seed) => {
      const dropped = ops.filter((_, i) => seed[i % seed.length] % 3 === 0);
      const kept = ops.filter((o) => !dropped.includes(o));
      const r = await makeReplica();
      await r.apply(kept);
      const vv = await r.versionVector();
      const devs = [...new Set(ops.map((o) => o.dev))];
      for (const dev of devs) {
        const have = new Set(kept.filter((o) => o.dev === dev).map((o) => o.seq));
        const n = prefix(have);
        expect(vv[dev] ?? 0).toBe(n);
      }
      await r.apply(dropped);
      const full = await r.versionVector();
      for (const dev of devs) {
        expect(full[dev]).toBe(ops.filter((o) => o.dev === dev).length);
      }
    }),
    { numRuns: RUNS }
  );
});

import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { MemoryStore } from '../src/store';
import { makeReplica, opSet, permute, RUNS, seedArb } from './support/sync-gen';

test('Property 13: a store holding only the log, once rebuilt, matches the live one', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), seedArb, async (ops, seed) => {
      const live = await makeReplica('00000001');
      await live.apply(ops);

      const logOnly = new MemoryStore();
      for (const op of permute(ops, seed)) await logOnly.addOp(op);
      const rebuilt = await makeReplica('00000002', logOnly);
      const report = await rebuilt.rebuild();

      expect(await rebuilt.digest()).toBe(await live.digest());
      expect(report.repaired).toBe(report.fields);
      // Rebuilding a consistent store changes nothing.
      expect((await rebuilt.rebuild()).repaired).toBe(0);
    }),
    { numRuns: RUNS }
  );
});

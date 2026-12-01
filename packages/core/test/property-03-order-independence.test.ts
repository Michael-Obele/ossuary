import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { makeReplica, opSet, permute, RUNS, seedArb } from './support/sync-gen';

test('Property 3: any permutation of an op set gives the same digest', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), seedArb, async (ops, seed) => {
      const a = await makeReplica('00000001');
      const b = await makeReplica('00000002');
      await a.apply(ops);
      await b.apply(permute(ops, seed));
      expect(await b.digest()).toBe(await a.digest());
    }),
    { numRuns: RUNS }
  );
});

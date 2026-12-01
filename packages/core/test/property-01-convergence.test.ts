import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { applyBatches, makeReplica, opSet, permute, RUNS, seedArb } from './support/sync-gen';

test('Property 1: every replica that gets every op ends with the same digest', async () => {
  await fc.assert(
    fc.asyncProperty(
      opSet(),
      fc.integer({ min: 2, max: 5 }),
      fc.array(seedArb, { minLength: 5, maxLength: 5 }),
      fc.integer({ min: 1, max: 4 }),
      async (ops, n, seeds, batch) => {
        const digests: string[] = [];
        for (let i = 0; i < n; i++) {
          const r = await makeReplica(`0000000${i}`);
          // Each replica sees its own order, its own batching, and some ops twice.
          const order = permute(ops, seeds[i]);
          await applyBatches(r, [...order, ...order.slice(0, 2)], batch);
          digests.push(await r.digest());
        }
        expect(new Set(digests).size).toBe(1);
      }
    ),
    { numRuns: RUNS }
  );
});

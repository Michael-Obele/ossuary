import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { SimCluster } from '../src/sim';
import { arbActions, arbChaos, RUNS, runActions, simCols } from './support/sim-gen';

// Property 2: after heal and settle, every replica holds the same digest.
// Drop is capped at 70. Seed 12 at drop 69 needs 65 settle rounds, so the budget is 200.
test('Property 2: convergence under chaos ends with one digest', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 0, max: 2 ** 31 - 1 }),
      fc.integer({ min: 2, max: 4 }),
      arbChaos(70),
      arbActions(70),
      async (seed, replicas, chaos, actions) => {
        const cluster = await SimCluster.create({ replicas, seed, collections: simCols });
        cluster.net.setChaos(chaos);
        await runActions(cluster, actions);
        cluster.net.heal();
        await cluster.settle(200);
        expect(await cluster.converged()).toBe(true);
      }
    ),
    { numRuns: RUNS }
  );
});

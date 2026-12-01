import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { SimCluster } from '../src/sim';
import { arbActions, arbChaos, RUNS, runActions, simCols } from './support/sim-gen';

// Property 1: the same seed and the same actions give the same digests and counters.
test('Property 1: a seeded run replays exactly', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 0, max: 2 ** 31 - 1 }),
      fc.integer({ min: 2, max: 4 }),
      arbChaos(),
      arbActions(),
      async (seed, replicas, chaos, actions) => {
        const play = async () => {
          const cluster = await SimCluster.create({ replicas, seed, collections: simCols });
          cluster.net.setChaos(chaos);
          await runActions(cluster, actions);
          await cluster.settle(5);
          const digests: string[] = [];
          for (let i = 0; i < cluster.size; i++) digests.push(await cluster.digest(i));
          return { digests, stats: cluster.net.stats };
        };
        expect(await play()).toEqual(await play());
      }
    ),
    { numRuns: RUNS }
  );
});

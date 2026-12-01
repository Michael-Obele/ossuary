import { expect, test } from 'bun:test';
import { SimCluster } from '../src/sim';
import { runActions, simCols, type SimAction } from './support/sim-gen';

// Property 2 regression: seed 12 at drop 69 needs 65 settle rounds. A 50-round budget failed.
test('Property 2 regression: seed 12 schedule converges within 200 settle rounds', async () => {
  const cluster = await SimCluster.create({ replicas: 2, seed: 12, collections: simCols });
  cluster.net.setChaos({ drop: 1, duplicate: 0, reorder: 18 });
  const actions: SimAction[] = [
    { t: 'write', i: 6, k: 0, f: 'name', v: 'g7)"rs' },
    { t: 'heal' },
    { t: 'chaos', c: { drop: 69, duplicate: 5, reorder: 100 } },
    { t: 'write', i: 6, k: 0, f: 'age', v: 93 },
    { t: 'remove', i: 0, k: 0 }
  ];
  await runActions(cluster, actions);
  cluster.net.heal();
  const rounds = await cluster.settle(200);
  expect(await cluster.converged()).toBe(true);
  expect(rounds).toBeLessThan(200);
});

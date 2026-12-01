import { expect, test } from 'bun:test';
import { SimCluster } from '../src/sim';
import { simCols, SIM_KEYS } from './support/sim-gen';

test('records shows a device only what has reached it', async () => {
  const c = await SimCluster.create({ replicas: 2, seed: 11, collections: simCols });
  await c.write(0, 'patient', SIM_KEYS[0], 'name', 'Ada');
  expect(await c.records(1, 'patient')).toEqual([]);
  await c.settle();
  const seen = await c.records(1, 'patient');
  expect(seen.map((r) => r.fields)).toEqual([{ name: 'Ada' }]);
});

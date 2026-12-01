import { expect, test } from 'bun:test';
import { SimCluster, seededRandom } from '../src/sim';
import { simCols, SIM_KEYS } from './support/sim-gen';

test('seededRandom gives the same numbers for the same seed, all in [0, 1)', () => {
  const a = seededRandom(42);
  const b = seededRandom(42);
  const xs = Array.from({ length: 100 }, () => a());
  expect(xs).toEqual(Array.from({ length: 100 }, () => b()));
  expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
});

test('a write reaches every replica after settle', async () => {
  const c = await SimCluster.create({ replicas: 3, seed: 7, collections: simCols });
  await c.write(0, 'patient', SIM_KEYS[0], 'name', 'Ada');
  expect(await c.converged()).toBe(false);
  expect(await c.settle()).toBeGreaterThan(0);
  expect(await c.converged()).toBe(true);
});

test('a cut link keeps two groups apart until heal', async () => {
  const c = await SimCluster.create({ replicas: 2, seed: 9, collections: simCols });
  c.net.partition([c.device(0)], [c.device(1)]);
  await c.write(0, 'patient', SIM_KEYS[0], 'name', 'Ada');
  await c.settle(5);
  expect(await c.converged()).toBe(false);
  c.net.heal();
  await c.settle(5);
  expect(await c.converged()).toBe(true);
});

test('create rejects a cluster outside 2 to 8 replicas', async () => {
  for (const replicas of [1, 9]) {
    const err = await SimCluster.create({ replicas, seed: 1 }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RangeError);
  }
});

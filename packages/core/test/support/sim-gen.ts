import * as fc from 'fast-check';
import * as v from 'valibot';
import { defineCollections } from '../../src/schema';
import type { SimChaos, SimCluster } from '../../src/sim';

const requested = Number(Bun.env.FC_NUM_RUNS);
export const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

export const simCols = defineCollections({
  patient: { fields: { name: v.string(), age: v.number() } }
});
export const SIM_KEYS = ['0123456789ab', 'abcdefghjkmn'];

export type SimAction =
  | { t: 'write'; i: number; k: number; f: 'name' | 'age'; v: string | number }
  | { t: 'remove'; i: number; k: number }
  | { t: 'exchange'; from: number; to: number }
  | { t: 'chaos'; c: SimChaos }
  | { t: 'cut'; a: number[]; b: number[] }
  | { t: 'heal' };

const idx = fc.nat(7);
const pct = fc.integer({ min: 0, max: 100 });

export const arbChaos = (maxDrop = 100): fc.Arbitrary<SimChaos> =>
  fc.record({ drop: fc.integer({ min: 0, max: maxDrop }), duplicate: pct, reorder: pct });

const arbWrite: fc.Arbitrary<SimAction> = fc.oneof(
  fc.record({
    t: fc.constant('write' as const),
    i: idx,
    k: fc.nat(1),
    f: fc.constant('name' as const),
    v: fc.string({ maxLength: 6 })
  }),
  fc.record({
    t: fc.constant('write' as const),
    i: idx,
    k: fc.nat(1),
    f: fc.constant('age' as const),
    v: fc.integer({ min: 0, max: 120 })
  })
);

/** Random cluster actions. Replica numbers are reduced modulo the cluster size by the test. */
export const arbActions = (maxDrop = 100, max = 25): fc.Arbitrary<SimAction[]> =>
  fc.array(
    fc.oneof(
      arbWrite,
      fc.record({ t: fc.constant('remove' as const), i: idx, k: fc.nat(1) }),
      fc.record({ t: fc.constant('exchange' as const), from: idx, to: idx }),
      fc.record({ t: fc.constant('chaos' as const), c: arbChaos(maxDrop) }),
      fc.record({
        t: fc.constant('cut' as const),
        a: fc.array(idx, { minLength: 1, maxLength: 3 }),
        b: fc.array(idx, { minLength: 1, maxLength: 3 })
      }),
      fc.constant<SimAction>({ t: 'heal' })
    ),
    { maxLength: max }
  );

/** Plays actions on a cluster. Indexes wrap to the cluster size; a bad write is skipped, not thrown. */
export async function runActions(cluster: SimCluster, actions: SimAction[]): Promise<void> {
  const n = cluster.size;
  for (const a of actions) {
    switch (a.t) {
      case 'write':
        await cluster.write(a.i % n, 'patient', SIM_KEYS[a.k % 2], a.f, a.v);
        break;
      case 'remove':
        await cluster.remove(a.i % n, 'patient', SIM_KEYS[a.k % 2]);
        break;
      case 'exchange':
        if (a.from % n !== a.to % n) await cluster.exchange(a.from % n, a.to % n);
        break;
      case 'chaos':
        cluster.net.setChaos(a.c);
        break;
      case 'cut':
        cluster.net.partition(
          a.a.map((i) => cluster.device(i % n)),
          a.b.map((i) => cluster.device(i % n))
        );
        break;
      case 'heal':
        cluster.net.heal();
        break;
    }
  }
}

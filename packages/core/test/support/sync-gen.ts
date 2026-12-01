import * as fc from 'fast-check';
import * as v from 'valibot';
import { Clock } from '../../src/hlc';
import type { Op } from '../../src/ops';
import { Replica } from '../../src/replica';
import { defineCollections } from '../../src/schema';
import { MemoryStore } from '../../src/store';

const requested = Number(Bun.env.FC_NUM_RUNS);
export const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

export const cols = defineCollections({
  patient: { fields: { name: v.string(), age: v.number() } }
});
export const KEYS = ['0123456789ab', 'abcdefghjkmn'];
const DEVS = ['aaaaaaaa', 'bbbbbbbb', 'cccccccc', 'dddddddd', 'eeeeeeee'];

/** Far ahead of every generated stamp, so the drift guard never fires. */
const NOW = 10_000_000;

export async function makeReplica(dev = 'ffffffff', store = new MemoryStore()) {
  const clock = await Clock.create({ dev, now: () => NOW });
  return new Replica({ store, deviceId: dev, clock, collections: cols });
}

const field = fc.oneof(
  fc.record({ f: fc.constant('name'), v: fc.string({ maxLength: 8 }) }),
  fc.record({ f: fc.constant('age'), v: fc.integer({ min: 0, max: 120 }) }),
  fc.record({ f: fc.constant('$del'), v: fc.boolean() })
);

const rawOp = fc.record({
  dt: fc.integer({ min: 1, max: 50 }),
  counter: fc.integer({ min: 0, max: 3 }),
  k: fc.constantFrom(...KEYS),
  fv: field
});

/** Honest device logs: seq 1..n, stamps strictly rising per device, devices differ. */
export const opSet = (maxDevs = 5, maxOps = 6): fc.Arbitrary<Op[]> =>
  fc
    .array(fc.array(rawOp, { minLength: 1, maxLength: maxOps }), {
      minLength: 2,
      maxLength: maxDevs
    })
    .map((logs) =>
      logs.flatMap((log, i) => {
        let wall = 0;
        return log.map((r, j): Op => {
          wall += r.dt;
          return {
            dev: DEVS[i],
            seq: j + 1,
            wall,
            counter: r.counter,
            c: 'patient',
            k: r.k,
            f: r.fv.f,
            v: r.fv.v
          };
        });
      })
    );

/** Deterministic shuffle from a seed array, so fast-check can shrink it. */
export function permute<T>(items: T[], seed: number[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.abs(seed[i % Math.max(seed.length, 1)] ?? 0) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const seedArb = fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 1, maxLength: 30 });

/** Applies in batches of the given size (at least 1), in the given order. */
export async function applyBatches(r: Replica, ops: Op[], size: number): Promise<void> {
  for (let i = 0; i < ops.length; i += size) await r.apply(ops.slice(i, i + size));
}

import type { Circle } from '../../src/envelope';

/** A circle from a seed byte; different seeds differ in tag and key. */
export const makeCircle = (seed: number): Circle => ({
  id: new Uint8Array(8).fill(seed),
  key: new Uint8Array(32).fill(seed + 1),
  name: 'Demo',
  creator: 'aaaaaaaa'
});

import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { chunkOps } from '../src/codec';
import { opId } from '../src/ops';
import { readPacket } from '../src/packets';
import { makeCircle, makeReplica, opSet, permute, RUNS, seedArb } from './support/sync-gen';

const C = makeCircle(1);

test('Property 10: chunks fit the budget, hold every op once, and apply in any order', async () => {
  await fc.assert(
    fc.asyncProperty(
      opSet(),
      fc.integer({ min: 300, max: 1200 }),
      seedArb,
      async (ops, budget, seed) => {
        const chunks = await chunkOps(C, ops, budget);
        const bodies = [];
        for (const c of chunks) {
          expect(c.length).toBeLessThanOrEqual(budget);
          const r = await readPacket(C, c);
          if (!r.ok || r.kind !== 'response') throw new Error('chunk did not read back');
          bodies.push(r);
        }
        const ids = bodies.flatMap((b) => b.ops.map(opId)).sort();
        expect(ids).toEqual(ops.map(opId).sort());

        // Any subset in any order: never throws, and the result is a subset of the full merge.
        const subset = permute(bodies, seed).filter((_, i) => seed[i % seed.length] % 3 !== 0);
        const r = await makeReplica();
        for (const b of subset) await r.apply(b.ops);
        const held = new Set((await r.opsSince({})).map(opId));
        const all = new Set(ops.map(opId));
        for (const id of held) expect(all.has(id)).toBe(true);

        const full = await makeReplica();
        await full.apply(ops);
        const part = await makeReplica();
        await part.apply(subset.flatMap((b) => b.ops));
        const partHeld = new Set((await part.opsSince({})).map(opId));
        const fullHeld = new Set((await full.opsSince({})).map(opId));
        for (const id of partHeld) expect(fullHeld.has(id)).toBe(true);
      }
    ),
    { numRuns: RUNS }
  );
});

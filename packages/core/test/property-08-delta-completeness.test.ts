import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { makeRequest, makeResponse, readPacket } from '../src/packets';
import { makeCircle, makeReplica, opSet, RUNS, seedArb } from './support/sync-gen';

const C = makeCircle(1);

test('Property 8: applying every response chunk gives B every op A holds', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), seedArb, async (ops, seed) => {
      const a = await makeReplica('aaaa0001');
      const b = await makeReplica('bbbb0002');
      await a.apply(ops);
      await b.apply(ops.filter((_, i) => seed[i % seed.length] % 2 === 0));

      const req = await readPacket(C, await makeRequest(b, C, 1));
      if (!req.ok || req.kind !== 'request') throw new Error('request did not read back');
      for (const chunk of await makeResponse(a, C, req, 600)) {
        const r = await readPacket(C, chunk);
        if (!r.ok || r.kind !== 'response') throw new Error('chunk did not read back');
        await b.apply(r.ops);
      }

      const heldB = new Set((await b.opsSince({})).map((o) => `${o.dev}:${o.seq}`));
      for (const o of await a.opsSince({})) expect(heldB.has(`${o.dev}:${o.seq}`)).toBe(true);
      const vvA = await a.versionVector();
      const vvB = await b.versionVector();
      for (const dev of Object.keys(vvA)) expect(vvB[dev] ?? 0).toBeGreaterThanOrEqual(vvA[dev]);
      expect(await b.digest()).toBe(await a.digest());
    }),
    { numRuns: RUNS }
  );
});

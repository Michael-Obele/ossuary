import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { makeReplica, opSet, RUNS } from './support/sync-gen';

test('Property 2: a second apply changes nothing and reports every op as duplicate', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), async (ops) => {
      const r = await makeReplica();
      const first = await r.apply(ops);
      expect(first.applied).toBe(ops.length);
      const digest = await r.digest();
      const vv = await r.versionVector();
      const second = await r.apply(ops);
      expect(second.duplicate).toBe(ops.length);
      expect(second.applied).toBe(0);
      expect(await r.digest()).toBe(digest);
      expect(await r.versionVector()).toEqual(vv);
    }),
    { numRuns: RUNS }
  );
});

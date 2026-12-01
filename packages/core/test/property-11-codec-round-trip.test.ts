import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { decodeResponse, encodeResponse } from '../src/codec';
import { open, seal } from '../src/envelope';
import { KIND_RESPONSE } from '../src/wire';
import { makeCircle, opSet, RUNS } from './support/sync-gen';

const C = makeCircle(1);

test('Property 11: decodeBody(encodeBody(ops)) returns the same ops, compressed or not', async () => {
  await fc.assert(
    fc.asyncProperty(opSet(), async (ops) => {
      const body = encodeResponse('0a1b2c3d', 0, 1, ops);
      const plain = decodeResponse(body);
      expect(plain?.ops).toEqual(ops);
      expect(plain?.dropped).toBe(0);

      // Through the envelope too, which deflates when that is smaller.
      const opened = await open(C, await seal(C, KIND_RESPONSE, body));
      if (!opened.ok) throw new Error('open failed');
      expect(decodeResponse(opened.body)?.ops).toEqual(ops);

      // A body that always compresses (repeated ops) still round trips.
      const rep = [...ops, ...ops];
      const sealed = await seal(C, KIND_RESPONSE, encodeResponse('0a1b2c3d', 0, 1, rep));
      const o2 = await open(C, sealed);
      if (!o2.ok) throw new Error('open failed');
      expect(decodeResponse(o2.body)?.ops).toEqual(rep);
    }),
    { numRuns: RUNS }
  );
});

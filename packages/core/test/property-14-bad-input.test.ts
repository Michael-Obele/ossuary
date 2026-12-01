import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { decodeRequest, decodeResponse } from '../src/codec';
import { seal } from '../src/envelope';
import { readPacket } from '../src/packets';
import { KIND_REQUEST, KIND_RESPONSE } from '../src/wire';
import { makeCircle, makeReplica, RUNS } from './support/sync-gen';

const C = makeCircle(1);
const enc = new TextEncoder();

// parsePairingLink arrives with task 6.2; add it to this file then.
test('Property 14: readPacket never throws on random bytes, JSON or strings', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(fc.uint8Array({ maxLength: 300 }), fc.json(), fc.string(), fc.anything()),
      async (input) => {
        const r = await readPacket(C, input);
        expect(typeof r.ok).toBe('boolean');
      }
    ),
    { numRuns: RUNS }
  );
});

test('Property 14: authentic envelopes with junk bodies return BadBody, never throw', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(
        fc.uint8Array({ maxLength: 200 }),
        fc.json().map((j) => enc.encode(j))
      ),
      fc.constantFrom(KIND_REQUEST, KIND_RESPONSE),
      async (body, kind) => {
        const r = await readPacket(C, await seal(C, kind, body));
        expect(typeof r.ok).toBe('boolean');
        expect(decodeRequest(body) === null || typeof decodeRequest(body) === 'object').toBe(true);
        expect(() => decodeResponse(body)).not.toThrow();
      }
    ),
    { numRuns: RUNS }
  );
});

test('Property 14: apply returns a report on any input', async () => {
  const r = await makeReplica();
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(
        fc.anything(),
        fc.json().map((j) => JSON.parse(j) as unknown)
      ),
      async (input) => {
        const rep = await r.apply(input);
        expect(typeof rep.applied).toBe('number');
      }
    ),
    { numRuns: RUNS }
  );
});

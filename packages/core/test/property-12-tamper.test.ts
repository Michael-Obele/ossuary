import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { open, seal } from '../src/envelope';
import { KIND_REQUEST } from '../src/wire';
import { makeCircle, RUNS } from './support/sync-gen';

const C = makeCircle(1);

test('Property 12: any single flipped bit fails with a typed error and no data', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.uint8Array({ maxLength: 200 }),
      fc.nat(),
      fc.integer({ min: 0, max: 7 }),
      async (body, at, bit) => {
        const sealed = await seal(C, KIND_REQUEST, body);
        const bad = sealed.slice();
        bad[at % bad.length] ^= 1 << bit;
        const r = await open(C, bad);
        expect(r.ok).toBe(false);
        if (!r.ok) {
          expect(typeof r.error.code).toBe('string');
          expect('body' in r).toBe(false);
        }
      }
    ),
    { numRuns: RUNS }
  );
});

test('Property 12: another circle gets WrongCircle or Tampered', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.uint8Array({ maxLength: 200 }),
      fc.integer({ min: 0, max: 200 }),
      fc.uint8Array({ minLength: 32, maxLength: 32 }),
      async (body, seed, key) => {
        const sealed = await seal(C, KIND_REQUEST, body);
        const other = makeCircle(seed);
        const r = await open(other, sealed);
        const sameTag = other.id.slice(0, 4).join() === C.id.slice(0, 4).join();
        if (sameTag && other.key.join() === C.key.join()) return; // same circle
        expect(r.ok).toBe(false);
        if (!r.ok) expect(['WrongCircle', 'Tampered']).toContain(r.error.code);
        // Right tag, wrong key.
        const wrongKey = await open({ ...C, key }, sealed);
        if (key.join() !== C.key.join()) {
          expect(wrongKey.ok).toBe(false);
          if (!wrongKey.ok) expect(['WrongCircle', 'Tampered']).toContain(wrongKey.error.code);
        }
      }
    ),
    { numRuns: RUNS }
  );
});

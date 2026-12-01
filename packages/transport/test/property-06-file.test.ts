import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { fileName, packFile, unpackFile } from '../src/file';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;
const envelopes = fc.array(fc.uint8Array({ minLength: 0, maxLength: 200 }), { maxLength: 12 });

test('Property 6: unpackFile(packFile(list)) equals the list', () => {
  fc.assert(
    fc.property(envelopes, (list) => {
      const r = unpackFile(packFile(list));
      expect(r.ok && r.value).toEqual(list);
    }),
    { numRuns: RUNS }
  );
});

test('Property 6: a cut file errors, never throws, never returns a partial list', () => {
  fc.assert(
    fc.property(envelopes, fc.nat(), (list, n) => {
      const bytes = packFile(list);
      const cut = n % bytes.length; // strictly shorter
      const r = unpackFile(bytes.slice(0, cut));
      // A cut exactly between records is a valid shorter file; the format has no count.
      const boundaries = new Set<number>([5]);
      let at = 5;
      for (const e of list) boundaries.add((at += 4 + e.length));
      if (cut >= 5 && boundaries.has(cut)) {
        // Proof of the format limit: the cut bytes are exactly what packFile writes
        // for a shorter list, so no reader can tell the two apart without a count.
        expect<unknown>(r.ok && bytes.slice(0, cut)).toEqual(packFile(r.ok ? r.value : []));
      } else expect(r.ok).toBe(false);
    }),
    { numRuns: RUNS }
  );
});

test('layout, foreign bytes and bad input', () => {
  expect(packFile([new Uint8Array([9])])).toEqual(
    new Uint8Array([0x4f, 0x53, 0x53, 0x46, 1, 0, 0, 0, 1, 9])
  );
  expect(unpackFile(new Uint8Array([1, 2, 3, 4, 5, 6]))).toEqual({ ok: false, error: 'BadMagic' });
  expect(unpackFile(new Uint8Array([0x4f, 0x53, 0x53, 0x46, 2]))).toEqual({
    ok: false,
    error: 'UnsupportedVersion'
  });
  expect(unpackFile(new Uint8Array())).toEqual({ ok: false, error: 'Truncated' });
  expect(unpackFile('x')).toEqual({ ok: false, error: 'BadMagic' });
  // Declared length far past the end.
  expect(unpackFile(new Uint8Array([0x4f, 0x53, 0x53, 0x46, 1, 255, 255, 255, 255, 0]))).toEqual({
    ok: false,
    error: 'Truncated'
  });
});

test('fileName follows the pattern', () => {
  const when = new Date(Date.UTC(2026, 10, 5, 9, 7));
  expect(fileName('Ada & Co. Market!', 'request', when)).toBe(
    'ossuary-ada-co-market-request-20261105-0907.ossuary'
  );
  expect(fileName('???', 'response', when)).toMatch(/^ossuary-circle-response-/);
  fc.assert(
    fc.property(fc.string(), (s) => {
      expect(fileName(s, 'request', when)).toMatch(
        /^ossuary-[a-z0-9-]+-request-\d{8}-\d{4}\.ossuary$/
      );
    }),
    { numRuns: RUNS }
  );
});

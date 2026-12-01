import { describe, expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { fromBase64Url, toBase64Url } from '../src/b64u';
import { newBundleId, newDeviceId, newRecordKey } from '../src/ids';
import { ID_ALPHABET, RECORD_KEY_LENGTH } from '../src/wire';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

describe('ids', () => {
  test('record keys are 12 chars from the alphabet', () => {
    for (let i = 0; i < 500; i++) {
      const k = newRecordKey();
      expect(k).toHaveLength(RECORD_KEY_LENGTH);
      for (const ch of k) expect(ID_ALPHABET).toContain(ch);
    }
  });
  test('device and bundle ids are 8 lowercase hex chars', () => {
    for (let i = 0; i < 200; i++) {
      expect(newDeviceId()).toMatch(/^[0-9a-f]{8}$/);
      expect(newBundleId()).toMatch(/^[0-9a-f]{8}$/);
    }
  });
  test('ids are not constant', () => {
    expect(new Set(Array.from({ length: 50 }, newRecordKey)).size).toBe(50);
  });
});

describe('base64url', () => {
  test('round trip', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 200 }), (b) => {
        const t = toBase64Url(b);
        expect(t).toMatch(/^[A-Za-z0-9_-]*$/);
        expect(fromBase64Url(t)).toEqual(b);
      }),
      { numRuns: RUNS }
    );
  });
  test('matches Buffer base64url', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 100 }), (b) => {
        expect(toBase64Url(b)).toBe(Buffer.from(b).toString('base64url'));
      }),
      { numRuns: RUNS }
    );
  });
  test('bad input returns null and never throws', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const r = fromBase64Url(s);
        expect(r === null || r instanceof Uint8Array).toBe(true);
      }),
      { numRuns: RUNS }
    );
    expect(fromBase64Url('a')).toBeNull();
    expect(fromBase64Url('ab==')).toBeNull();
    expect(fromBase64Url('+/')).toBeNull();
    expect(fromBase64Url('ab')).toBeNull(); // non-canonical tail
  });
});

import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { decodeB64u, encodeB64u } from '../src/base64url';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

// GSM-7 basic set (GSM 03.38 default alphabet, without the extension table).
const GSM7_BASIC = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'
);

test('Property 2: base64url round trips, has no padding, and is GSM-7 safe', () => {
  fc.assert(
    fc.property(fc.uint8Array({ minLength: 0, maxLength: 1200 }), (b) => {
      const text = encodeB64u(b);
      expect(text).toMatch(/^[A-Za-z0-9_-]*$/);
      for (const ch of text) expect(GSM7_BASIC.has(ch)).toBe(true);
      expect(decodeB64u(text)).toEqual(b);
    }),
    { numRuns: RUNS }
  );
});

test('base64url decode returns null on padding and foreign characters', () => {
  expect(decodeB64u('AA==')).toBeNull();
  expect(decodeB64u('A+/A')).toBeNull();
  expect(decodeB64u('A')).toBeNull();
});

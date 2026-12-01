import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { BUDGET_SMS } from '@ossuary/core';
import { smsParts, smsText } from '../src/sms';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

// GSM-7 basic set (GSM 03.38 default alphabet, without the extension table).
const GSM7_BASIC = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'
);

test('Property 8: smsParts is 1 up to 160 and ceil(length/153) above', () => {
  fc.assert(
    fc.property(fc.string({ maxLength: 1500 }), (s) => {
      const expected = s.length <= 160 ? 1 : Math.ceil(s.length / 153);
      expect(smsParts(s)).toBe(expected);
    }),
    { numRuns: RUNS }
  );
  expect([smsParts(''), smsParts('a'.repeat(160)), smsParts('a'.repeat(161))]).toEqual([1, 1, 2]);
  expect(smsParts('a'.repeat(306))).toBe(2);
  expect(smsParts('a'.repeat(307))).toBe(3);
});

test('Property 8: any envelope within the sms budget is at most 10 parts and GSM-7 only', () => {
  fc.assert(
    fc.property(fc.uint8Array({ minLength: 0, maxLength: BUDGET_SMS }), (env) => {
      const text = smsText(env);
      expect(smsParts(text)).toBeLessThanOrEqual(10);
      for (const ch of text) expect(GSM7_BASIC.has(ch)).toBe(true);
    }),
    { numRuns: RUNS }
  );
  // Worst case: the full budget.
  expect(smsParts(smsText(new Uint8Array(BUDGET_SMS)))).toBe(7);
});

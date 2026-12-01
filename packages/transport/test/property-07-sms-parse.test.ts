import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { parseSmsText, smsLink, smsText } from '../src/sms';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;
const ws = fc.stringMatching(/^[ \t\r\n]{0,4}$/);
// Unrelated words never contain the marker.
const words = fc.stringMatching(/^[a-zA-Z0-9 ,!?]{0,20}$/).filter((w) => !w.includes('OSS1'));

test('Property 7: joined messages with whitespace and noise parse back in order', () => {
  fc.assert(
    fc.property(
      fc.array(fc.uint8Array({ minLength: 0, maxLength: 300 }), { maxLength: 8 }),
      fc.array(fc.tuple(ws, words, ws), { minLength: 9, maxLength: 9 }),
      (list, glue) => {
        // Text between messages ends in a space so a word can never touch the next marker.
        const joined = list
          .map((e, i) => glue[i][0] + glue[i][1] + ' ' + smsText(e))
          .join(glue[8][2]);
        const r = parseSmsText(joined);
        expect(r.ok && r.value).toEqual(list);
      }
    ),
    { numRuns: RUNS }
  );
});

test('whitespace inside a message (carrier line wraps) is removed', () => {
  const t = smsText(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]));
  const split = t.slice(0, 7) + '\n ' + t.slice(7);
  expect(parseSmsText(split)).toEqual({
    ok: true,
    value: [new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])]
  });
});

test('no envelope gives an empty list; bad body and non-strings give an error', () => {
  expect(parseSmsText('hello there')).toEqual({ ok: true, value: [] });
  expect(parseSmsText('OSS1.A.')).toEqual({ ok: false, error: 'BadEncoding' });
  expect(parseSmsText(42)).toEqual({ ok: false, error: 'BadEncoding' });
});

test('smsLink encodes the body, with and without a number', () => {
  expect(smsLink('+2340000000', 'OSS1.a-_.')).toBe('sms:+2340000000?&body=OSS1.a-_.');
  expect(smsLink(undefined, 'a b&c')).toBe('sms:?&body=a%20b%26c');
  expect(smsLink('', 'x')).toBe('sms:?&body=x');
});

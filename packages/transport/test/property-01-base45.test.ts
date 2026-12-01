import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { BadEncoding, decodeBase45, encodeBase45 } from '../src/base45';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;
const QR_ALPHABET = /^[0-9A-Z $%*+\-./:]*$/;
const bytes = fc.uint8Array({ minLength: 0, maxLength: 1200 });

test('Property 1: base45 round trips and uses only the QR alphanumeric alphabet', () => {
  fc.assert(
    fc.property(bytes, (b) => {
      const text = encodeBase45(b);
      expect(text).toMatch(QR_ALPHABET);
      expect(decodeBase45(text)).toEqual(b);
    }),
    { numRuns: RUNS }
  );
});

test('base45 matches the RFC 9285 examples', () => {
  const enc = (s: string) => encodeBase45(new TextEncoder().encode(s));
  expect(enc('AB')).toBe('BB8');
  expect(enc('Hello!!')).toBe('%69 VD92EX0');
  expect(enc('base-45')).toBe('UJCLQE7W581');
  expect(enc('ietf!')).toBe('QED8WEX0');
  expect(new TextDecoder().decode(decodeBase45('QED8WEX0'))).toBe('ietf!');
});

test('base45 rejects bad input with BadEncoding', () => {
  for (const bad of ['a', 'B', '!!!', 'GGW', 'ZZZ', 'A', 'AAAA', '::']) {
    expect(() => decodeBase45(bad)).toThrow(BadEncoding);
  }
  expect(decodeBase45('')).toEqual(new Uint8Array());
});

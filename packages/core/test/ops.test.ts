import { describe, expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { MAX_OP_BYTES } from '../src/wire';
import { opId, opJsonSize, validateOpShape } from '../src/ops';

const RUNS = Number(Bun.env.FC_NUM_RUNS) > 0 ? Number(Bun.env.FC_NUM_RUNS) : 200;
const good = {
  dev: 'a1b2c3d4',
  seq: 1,
  wall: 1000,
  counter: 0,
  c: 'patient',
  k: '0123456789ab',
  f: 'name',
  v: 'Ada'
};

describe('validateOpShape', () => {
  test('accepts a good op and builds a fresh copy without extras', () => {
    const r = validateOpShape({ ...good, extra: 1 });
    expect(r).toEqual({ ok: true, op: good });
    expect(opId(good)).toBe('a1b2c3d4:1');
  });
  test('accepts reserved collection and $del boolean only', () => {
    expect(validateOpShape({ ...good, c: '_device' }).ok).toBe(true);
    expect(validateOpShape({ ...good, f: '$del', v: true }).ok).toBe(true);
    expect(validateOpShape({ ...good, f: '$del', v: 'yes' }).ok).toBe(false);
    expect(validateOpShape({ ...good, f: '$other', v: 1 }).ok).toBe(false);
  });
  test.each([
    ['dev', 'ABCDEFGH'],
    ['seq', 0],
    ['seq', 1.5],
    ['wall', -1],
    ['counter', NaN],
    ['c', 'Patient'],
    ['c', '__x'],
    ['k', '0123456789ai'],
    ['k', 'short'],
    ['f', 'Bad'],
    ['v', undefined],
    ['v', Infinity],
    ['v', new Date()]
  ])('rejects bad %s = %p', (key, value) => {
    expect(validateOpShape({ ...good, [key]: value })).toEqual({ ok: false, reason: 'malformed' });
  });
  test('rejects over-size ops by UTF-8 bytes', () => {
    const big = { ...good, v: 'é'.repeat(150) };
    expect(opJsonSize(big)).toBeGreaterThan(MAX_OP_BYTES);
    expect(validateOpShape(big).ok).toBe(false);
  });
  test('Infinity size for unserialisable values', () => {
    expect(opJsonSize({ ...good, v: 1n })).toBe(Infinity);
  });
  test('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        const r = validateOpShape(x);
        expect(typeof r.ok).toBe('boolean');
      }),
      { numRuns: RUNS }
    );
  });
});

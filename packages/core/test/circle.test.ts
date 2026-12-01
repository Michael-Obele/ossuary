import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import { createCircle, pairingLink, parsePairingLink } from '../src/circle';

const origin = 'https://visits.example';
const same = (a: Uint8Array, b: Uint8Array) => Buffer.from(a).equals(Buffer.from(b));

describe('circle and pairing link', () => {
  test('link round trip', () => {
    const c = createCircle('Ward 3 Ọjà', 'a1b2c3d4');
    expect(c.id.length).toBe(8);
    expect(c.key.length).toBe(32);
    const link = pairingLink(c, origin);
    expect(link.startsWith(`${origin}/join#v1.`)).toBe(true);
    for (const text of [
      link,
      link.slice(link.indexOf('#')),
      link.slice(link.indexOf('#') + 1),
      `Join us: ${link}. Thanks`
    ]) {
      const r = parsePairingLink(text);
      if (!r.ok) throw r.error;
      expect(same(r.circle.id, c.id)).toBe(true);
      expect(same(r.circle.key, c.key)).toBe(true);
      expect(r.circle.name).toBe(c.name);
      expect(r.circle.creator).toBe(c.creator);
    }
  });
  test('empty name works', () => {
    const r = parsePairingLink(pairingLink(createCircle('', '00000000'), origin));
    expect(r.ok && r.circle.name).toBe('');
  });
  test('wrong version', () => {
    const link = pairingLink(createCircle('x', 'a1b2c3d4'), origin).replace('#v1.', '#v2.');
    const r = parsePairingLink(link);
    expect(!r.ok && r.error.code).toBe('UnsupportedVersion');
  });
  test('garbage', () => {
    for (const t of [
      '',
      'hello',
      '#v1.',
      '#v1.!!!',
      '#v1.AAAA',
      origin + '/join#v1.' + 'A'.repeat(200)
    ]) {
      const r = parsePairingLink(t);
      expect(!r.ok && r.error.code).toBe('BadLink');
    }
  });
  test('name over 24 bytes', () => {
    expect(() => createCircle('é'.repeat(13), 'a1b2c3d4')).toThrow(RangeError);
    expect(() => createCircle('é'.repeat(12), 'a1b2c3d4')).not.toThrow();
    const c = { ...createCircle('ok', 'a1b2c3d4'), name: 'n'.repeat(25) };
    const r = parsePairingLink(pairingLink(c, origin));
    expect(!r.ok && r.error.code).toBe('BadLink');
  });
  test('bad input never throws', () => {
    fc.assert(
      fc.property(fc.anything(), fc.string(), (a, s) => {
        parsePairingLink(a);
        parsePairingLink('#v1.' + s);
        parsePairingLink(s);
      }),
      { numRuns: 300 }
    );
  });
});

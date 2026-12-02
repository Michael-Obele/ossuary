import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import { pairingLink } from '../src/circle';
import type { Circle } from '../src/envelope';
import {
  JOIN_ALPHABET,
  JOIN_CHECK_MODULUS,
  JoinCodeError,
  joinCode,
  parseJoinCode,
  readJoinInput
} from '../src/join-code';
import { JOIN_CHANNEL_WARNINGS } from '../src/join-warnings';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;
const DASH = /[\u2013\u2014]/;

const hexChar = fc.constantFrom(...'0123456789abcdef'.split(''));
const nameUnit = fc.constantFrom('a', 'Z', ' ', '7', 'é', 'Ọ', '日', '😀');
const circleArb: fc.Arbitrary<Circle> = fc.record({
  id: fc.uint8Array({ minLength: 8, maxLength: 8 }),
  key: fc.uint8Array({ minLength: 32, maxLength: 32 }),
  creator: fc.array(hexChar, { minLength: 8, maxLength: 8 }).map((a) => a.join('')),
  name: fc
    .array(nameUnit, { maxLength: 24 })
    .map((a) => a.join(''))
    .filter((s) => new TextEncoder().encode(s).length <= 24)
});

const same = (a: Uint8Array, b: Uint8Array) => Buffer.from(a).equals(Buffer.from(b));
const sameCircle = (a: Circle, b: Circle) =>
  same(a.id, b.id) && same(a.key, b.key) && a.name === b.name && a.creator === b.creator;

// The test writes the check rule again on purpose. If the code and this copy drift, tests fail.
function check(lineIndex: number, lineCount: number, values: number[]): number[] {
  let sum = lineIndex + 1 + 16 * lineCount;
  values.forEach((v, i) => (sum += weight(i) * (v + 1)));
  const c = sum % 1021;
  return [c >> 5, c & 31];
}
function weight(i: number): number {
  let w = 1;
  for (let k = 0; k <= i; k++) w = (w * 456) % 1021;
  return w;
}
/** Builds a code from raw 5-bit values (version first) with correct checks. */
function raw(values: number[]): string {
  const out: string[] = [];
  const count = Math.ceil(values.length / 16);
  for (let at = 0; at < values.length; at += 16) {
    const part = values.slice(at, at + 16);
    out.push([...part, ...check(out.length, count, part)].map((v) => JOIN_ALPHABET[v]).join(''));
  }
  return out.join('\n');
}
/** Lines of a made code with hyphens and the space removed. */
const plain = (code: string) => code.split('\n').map((l) => l.replace(/[- ]/g, ''));
const valuesOf = (code: string) =>
  plain(code).flatMap((l) => [...l.slice(0, -2)].map((c) => JOIN_ALPHABET.indexOf(c)));

const demo: Circle = {
  id: Uint8Array.from({ length: 8 }, (_, i) => i + 1),
  key: Uint8Array.from({ length: 32 }, (_, i) => (i * 7 + 3) & 255),
  name: 'Ward 3 Clinic',
  creator: 'a1b2c3d4'
};
const GOLDEN = `1041-0610-50R3-GG0R BM
A24C-1Y9H-D6GX-M4JA 7J
GAXF-6AV3-KFA0-RH3W 87
PKPJ-AQCN-SR33-WXNE DM
WM6S-C7N2-QC5S-6881 TM
K411-PRTB-ED5H-G 4R`;

function ok(text: string): Circle {
  const r = parseJoinCode(text);
  if (!r.ok) throw r.error;
  return r.circle;
}
function err(text: unknown) {
  const r = parseJoinCode(text);
  if (r.ok) throw new Error('expected an error');
  return r.error;
}

describe('typed join code: format', () => {
  test('golden vector is the contract in docs/protocol.md 7.1', () => {
    expect(joinCode(demo)).toBe(GOLDEN);
    expect(sameCircle(ok(GOLDEN), demo)).toBe(true);
  });
  test('sizes: 0, 11 and 24 byte names', () => {
    const lines = (name: string) => joinCode({ ...demo, name }).split('\n').length;
    expect(lines('')).toBe(5);
    expect(lines('Ward 3 Clinic')).toBe(6);
    expect(lines('n'.repeat(24))).toBe(7);
  });
  test('every line is 4 groups of 4, a space, 2 check characters', () => {
    const all = joinCode(demo).split('\n');
    for (const l of all.slice(0, -1))
      expect(l).toMatch(/^([0-9A-Z]{4}-){3}[0-9A-Z]{4} [0-9A-Z]{2}$/);
  });
  test('alphabet has no I, L, O, U and no chat markers', () => {
    expect(JOIN_ALPHABET).toHaveLength(32);
    expect(JOIN_ALPHABET).not.toMatch(/[ILOU*~$=_`]/);
    expect(JOIN_CHECK_MODULUS).toBe(1021);
  });
  test('link and code carry the same circle', () => {
    const viaLink = readJoinInput(pairingLink(demo, 'https://x.example'));
    const viaCode = readJoinInput(joinCode(demo));
    expect(viaLink.ok && viaLink.via).toBe('link');
    expect(viaCode.ok && viaCode.via).toBe('code');
    expect(viaLink.ok && viaCode.ok && sameCircle(viaLink.circle, viaCode.circle)).toBe(true);
  });
});

describe('typed join code: round trip', () => {
  test('random circles, names of 0 to 24 bytes', () => {
    fc.assert(
      fc.property(circleArb, (c) => {
        expect(sameCircle(ok(joinCode(c)), c)).toBe(true);
      }),
      { numRuns: RUNS }
    );
  });
  test('tolerates case, hyphens, spaces, line ends and one long line', () => {
    fc.assert(
      fc.property(
        circleArb,
        fc.constantFrom('\n', '\r\n', ' ', '', '\n\n'),
        fc.boolean(),
        fc.boolean(),
        (c, sep, lower, spaced) => {
          let t = joinCode(c);
          t = t
            .split('\n')
            .map((l) => (spaced ? l.replace(/-/g, ' - ') : l.replace(/[- ]/g, '')))
            .join(sep);
          if (lower) t = t.toLowerCase();
          const got = ok(`  ${t}\n`);
          expect(sameCircle(got, c)).toBe(true);
        }
      ),
      { numRuns: RUNS }
    );
  });
  test('I and L read as 1, O reads as 0', () => {
    fc.assert(
      fc.property(circleArb, fc.boolean(), (c, lower) => {
        let t = joinCode(c)
          .replace(/1/g, lower ? 'l' : 'I')
          .replace(/0/g, lower ? 'o' : 'O');
        t = joinCode(c)
          .split('\n')
          .map((l, i) => (i === 0 ? l : t.split('\n')[i]))
          .join('\n');
        expect(sameCircle(ok(t), c)).toBe(true);
      }),
      { numRuns: RUNS }
    );
  });
});

describe('typed join code: one wrong character and one swap are always caught', () => {
  // Position 0 of line 1 is the version character. It has its own tests below.
  const wrongChar = (code: string, line: number, pos: number, to: string, sep: string) => {
    const ls = plain(code);
    ls[line] = ls[line].slice(0, pos) + to + ls[line].slice(pos + 1);
    return ls.join(sep);
  };
  test('every substitution at every position, with its line number', () => {
    for (const sep of ['\n', '']) {
      const ls = plain(joinCode(demo));
      ls.forEach((l, line) => {
        for (let pos = 0; pos < l.length; pos++) {
          if (line === 0 && pos === 0) continue;
          for (const to of JOIN_ALPHABET) {
            if (to === l[pos]) continue;
            const e = err(wrongChar(joinCode(demo), line, pos, to, sep));
            expect(e.code).toBe('BadCheck');
            expect(e.line).toBe(line + 1);
          }
        }
      });
    }
  });
  test('every swap of two different neighbours on a line, including the check characters', () => {
    for (const sep of ['\n', '']) {
      const ls = plain(joinCode(demo));
      ls.forEach((l, line) => {
        for (let pos = 0; pos + 1 < l.length; pos++) {
          if (l[pos] === l[pos + 1] || (line === 0 && pos === 0)) continue;
          const swapped = [...ls];
          swapped[line] = l.slice(0, pos) + l[pos + 1] + l[pos] + l.slice(pos + 2);
          const e = err(swapped.join(sep));
          expect(e.code).toBe('BadCheck');
          expect(e.line).toBe(line + 1);
        }
      });
    }
  });
  test('property: random circle, any position, any other character', () => {
    fc.assert(
      fc.property(
        circleArb,
        fc.nat(),
        fc.nat(),
        fc.integer({ min: 1, max: 31 }),
        fc.boolean(),
        (c, a, b, shift, newlines) => {
          const ls = plain(joinCode(c));
          const line = a % ls.length;
          const pos = b % ls[line].length;
          if (line === 0 && pos === 0) return;
          const to = JOIN_ALPHABET[(JOIN_ALPHABET.indexOf(ls[line][pos]) + shift) % 32];
          ls[line] = ls[line].slice(0, pos) + to + ls[line].slice(pos + 1);
          const e = err(ls.join(newlines ? '\n' : ''));
          expect(e.code).toBe('BadCheck');
          expect(e.line).toBe(line + 1);
        }
      ),
      { numRuns: RUNS * 5 }
    );
  });
  test('property: random circle, any neighbour swap', () => {
    fc.assert(
      fc.property(circleArb, fc.nat(), fc.nat(), fc.boolean(), (c, a, b, newlines) => {
        const ls = plain(joinCode(c));
        const line = a % ls.length;
        const pos = b % (ls[line].length - 1);
        const l = ls[line];
        if (l[pos] === l[pos + 1] || (line === 0 && pos === 0)) return;
        ls[line] = l.slice(0, pos) + l[pos + 1] + l[pos] + l.slice(pos + 2);
        const e = err(ls.join(newlines ? '\n' : ''));
        expect(e.code).toBe('BadCheck');
        expect(e.line).toBe(line + 1);
      }),
      { numRuns: RUNS * 5 }
    );
  });
  test('only the first bad line is reported', () => {
    const ls = plain(joinCode(demo));
    ls[3] = ls[3].slice(0, 5) + (ls[3][5] === '2' ? '3' : '2') + ls[3].slice(6);
    ls[1] = ls[1].slice(0, 5) + (ls[1][5] === '2' ? '3' : '2') + ls[1].slice(6);
    expect(err(ls.join('\n')).line).toBe(2);
  });
  test('two typos on one line: exact undetected rate from the check rule', () => {
    // Two typos at positions i < j with changes d1, d2 go unseen only if
    // w(i)*d1 + w(j)*d2 is 0 modulo 1021. A change d comes from 32 - |d| old/new pairs.
    let missed = 0;
    let total = 0;
    for (let i = 0; i < 16; i++)
      for (let j = i + 1; j < 16; j++)
        for (let d1 = -31; d1 <= 31; d1++)
          for (let d2 = -31; d2 <= 31; d2++) {
            if (d1 === 0 || d2 === 0) continue;
            const n = (32 - Math.abs(d1)) * (32 - Math.abs(d2));
            total += n;
            if ((((weight(i) * d1 + weight(j) * d2) % 1021) + 1021) % 1021 === 0) missed += n;
          }
    const rate = missed / total;
    console.log(
      `join code: two typos in the data part of one line, missed ${missed} of ${total} = ${(rate * 100).toFixed(4)}%`
    );
    expect(rate).toBeLessThan(1 / 1000);
  });
  test('two typos anywhere on a line, through the real reader (seeded sample)', () => {
    let seed = 12345;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const trials = 30_000;
    let missed = 0;
    for (let n = 0; n < trials; n++) {
      const key = Uint8Array.from({ length: 32 }, () => Math.floor(rnd() * 256));
      const c = { ...demo, key };
      const ls = plain(joinCode(c));
      const line = 1 + Math.floor(rnd() * (ls.length - 2)); // a full line that is not line 1
      const chars = [...ls[line]];
      const i = Math.floor(rnd() * 18);
      let j = Math.floor(rnd() * 17);
      if (j >= i) j++;
      for (const p of [i, j]) {
        const old = JOIN_ALPHABET.indexOf(chars[p]);
        chars[p] = JOIN_ALPHABET[(old + 1 + Math.floor(rnd() * 31)) % 32];
      }
      ls[line] = chars.join('');
      if (parseJoinCode(ls.join('\n')).ok) missed++;
    }
    console.log(
      `join code: two typos anywhere on one line, missed ${missed} of ${trials} (seeded sample)`
    );
    expect(missed / trials).toBeLessThan(1 / 300);
  }, 30_000);
});

describe('typed join code: errors', () => {
  test('wrong length is worded with the line and the counts', () => {
    const ls = joinCode(demo).split('\n');
    const short = ls.map((l, i) => (i === 2 ? l.replace('GAXF', 'GAX') : l));
    const e = err(short.join('\n'));
    expect(e.code).toBe('WrongLength');
    expect(e.line).toBe(3);
    expect(e.message).toBe('Line 3 has 15 characters, it should have 16');
    const long = ls.map((l, i) => (i === 2 ? l.replace('GAXF', 'GAXFF') : l));
    expect(err(long.join('\n')).message).toBe('Line 3 has 17 characters, it should have 16');
    const lastLong = ls.map((l, i) => (i === 5 ? 'K411-PRTB-ED5H-G1111 B5' : l));
    expect(err(lastLong.join('\n')).message).toBe(
      'Line 6 has 17 characters, it should have 16 or fewer'
    );
    expect(err(ls.slice(0, 5).join('\n') + '\nAB').message).toBe('Line 6 is too short');
  });
  test('a dropped character in one long line shows as a bad line, not a crash', () => {
    const t = plain(joinCode(demo)).join('');
    const e = err(t.slice(0, 20) + t.slice(21));
    expect(e.code).toBe('BadCheck');
    expect(e.line).toBe(2);
  });
  test('characters that are not allowed name the line', () => {
    const ls = joinCode(demo).split('\n');
    for (const bad of ['U', '*', '~', '$', '=', 'é']) {
      const t = ls.map((l, i) => (i === 3 ? l.replace('AQCN', 'AQC' + bad) : l)).join('\n');
      const e = err(t);
      expect(e.code).toBe('BadCharacter');
      expect(e.line).toBe(4);
    }
  });
  test('a first character other than 1 is an unsupported version', () => {
    for (const first of '0234567890') {
      const t = joinCode(demo).replace(/^1/, first);
      const e = err(t);
      expect(e.code).toBe('UnsupportedVersion');
    }
    const v2 = raw([2, ...valuesOf(joinCode(demo)).slice(1)]);
    expect(err(v2).code).toBe('UnsupportedVersion');
  });
  test('padding bits must be zero', () => {
    fc.assert(
      fc.property(circleArb, (c) => {
        const vals = valuesOf(joinCode(c));
        const chars = vals.length - 1;
        const pad = chars * 5 - Math.floor((chars * 5) / 8) * 8;
        if (pad === 0) return;
        for (let bit = 0; bit < pad; bit++) {
          const e = err(raw([...vals.slice(0, -1), vals[vals.length - 1] | (1 << bit)]));
          expect(e.code).toBe('BadPadding');
        }
        expect(sameCircle(ok(raw(vals)), c)).toBe(true);
      }),
      { numRuns: RUNS }
    );
  });
  test('a character count that does not round trip is rejected', () => {
    const vals = valuesOf(joinCode(demo));
    // 5 * n mod 8 is 5 or more for these counts, so no byte length gives n characters.
    for (const n of [73, 74, 75]) {
      const grow = [...vals];
      while (grow.length < n + 1) grow.push(0);
      const t = raw(grow.slice(0, n + 1));
      const r = parseJoinCode(t);
      const roundTrips = Math.ceil((Math.floor((n * 5) / 8) * 8) / 5) === n;
      if (!roundTrips) expect(!r.ok && r.error.code).toBe('BadSize');
    }
    expect(err(raw([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).code).toBe(
      'BadSize'
    );
  });
  test('a missing line or an extra line is rejected, never read as another circle', () => {
    const ls = joinCode(demo).split('\n');
    expect(err(ls.slice(0, 5).join('\n')).code).toBe('BadSize');
    // A repeated last line is treated as trailing text: the first six lines are the code.
    expect(sameCircle(ok([...ls, ls[5]].join('\n')), demo)).toBe(true);
    expect(err([ls[0], ls[1], ls[1], ...ls.slice(2)].join('\n')).code).toBe('BadCheck');
    expect(err(ls.filter((_, i) => i !== 2).join('\n')).code).toBe('BadCheck');
    expect(
      err(
        joinCode({ ...demo, name: '' })
          .split('\n')
          .slice(0, 3)
          .join('\n')
      ).code
    ).toBe('BadSize');
  });
  test('a name that is not UTF-8 is rejected', () => {
    const bytes = Uint8Array.from([...demo.id, ...demo.key, 1, 2, 3, 4, 0xff, 0xfe]);
    const vals: number[] = [1];
    let acc = 0;
    let bits = 0;
    for (const b of bytes) {
      acc = (acc << 8) | b;
      bits += 8;
      while (bits >= 5) {
        bits -= 5;
        vals.push((acc >> bits) & 31);
      }
      acc &= (1 << bits) - 1;
    }
    if (bits) vals.push((acc << (5 - bits)) & 31);
    expect(err(raw(vals)).code).toBe('BadContent');
  });
});

describe('typed join code: pasted text', () => {
  const code = joinCode(demo);
  test('finds a code between other lines', () => {
    const boxes = [
      `Here is the code:\n${code}\nThanks!`,
      '```\n' + code + '\n```',
      `Join my circle.\n\n${plain(code).join('\n')}\n\nDelete this after.`,
      `> ${code.split('\n').join('\n> ')}`
    ];
    for (const b of boxes) expect(sameCircle(ok(b), demo)).toBe(true);
  });
  test('a code with a full last line also works inside text', () => {
    const c = { ...demo, name: 'x'.repeat(24) };
    const ls = joinCode(c).split('\n');
    const t = `hello there\n${ls.join('\n')}\nthanks`;
    expect(sameCircle(ok(t), c)).toBe(true);
  });
  test('prose is a typed error', () => {
    for (const t of [
      '',
      '   ',
      'hello',
      'Please join my circle, the code is in the other message.',
      'Meet at the clinic at noon\nbring the register\nthank you',
      'The quick brown fox jumps over the lazy dog',
      '1 2 3'
    ]) {
      const r = parseJoinCode(t);
      expect(r.ok).toBe(false);
      expect(!r.ok && r.error instanceof JoinCodeError).toBe(true);
    }
    expect(err('Please join my circle.').code).toBe('NotACode');
  });
  test('fuzz: random text never throws', () => {
    const words = [
      'join',
      'the',
      'circle',
      '1ABC',
      'noon',
      'v1.',
      'code',
      'a',
      '0',
      'x1y2',
      'Ward'
    ];
    const sentence = fc
      .array(fc.constantFrom(...words), { minLength: 1, maxLength: 60 })
      .map((a) => a.join(' '));
    const paragraph = fc.array(sentence, { maxLength: 8 }).map((a) => a.join('\n'));
    fc.assert(
      fc.property(
        fc.oneof(
          fc.anything(),
          fc.string({ maxLength: 400 }),
          fc.string({ unit: 'binary', maxLength: 400 }),
          sentence,
          paragraph,
          fc.stringMatching(/^[0-9A-Za-z \n-]{0,300}$/)
        ),
        (x) => {
          const r = parseJoinCode(x);
          expect(typeof r.ok).toBe('boolean');
          if (!r.ok) expect(r.error).toBeInstanceOf(JoinCodeError);
          const j = readJoinInput(x);
          expect(typeof j.ok).toBe('boolean');
        }
      ),
      { numRuns: RUNS * 5 }
    );
  });
  test('fuzz: random sentences never read as a circle', () => {
    const words = ['join', 'the', 'circle', 'noon', 'code', 'a', 'Ward', 'visit', 'tomorrow'];
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...words), { minLength: 1, maxLength: 80 }), (w) => {
        expect(parseJoinCode(w.join(' ')).ok).toBe(false);
        expect(readJoinInput(w.join('\n')).ok).toBe(false);
      }),
      { numRuns: RUNS }
    );
  });
  test('fuzz: damaged real codes never throw and never give a different circle', () => {
    fc.assert(
      fc.property(
        circleArb,
        fc.array(fc.tuple(fc.nat(), fc.string({ maxLength: 2 })), { minLength: 1, maxLength: 4 }),
        (c, edits) => {
          let t = joinCode(c);
          for (const [at, s] of edits) {
            const p = at % (t.length + 1);
            t = t.slice(0, p) + s + t.slice(p + (at % 3 === 0 ? 1 : 0));
          }
          const r = parseJoinCode(t);
          if (r.ok && !sameCircle(r.circle, c)) {
            // A different circle came out. With 4 edits this is the check rule's real miss rate.
            throw new Error(`accepted a damaged code: ${JSON.stringify(t)}`);
          }
        }
      ),
      { numRuns: RUNS * 5 }
    );
  });
});

describe('join box: link or code', () => {
  const link = pairingLink(demo, 'https://visits.example');
  test('reads either', () => {
    expect(readJoinInput(link).ok).toBe(true);
    expect(readJoinInput(`Join: ${link}`).ok).toBe(true);
    expect(readJoinInput(joinCode(demo)).ok).toBe(true);
  });
  test('error comes from the reader whose anchor matched', () => {
    const v2 = readJoinInput(link.replace('#v1.', '#v2.'));
    expect(!v2.ok && v2.error.code).toBe('UnsupportedVersion');
    expect(!v2.ok && v2.error.message).toMatch(/link/);
    const badLink = readJoinInput('https://x.example/join#v1.AAAA');
    expect(!badLink.ok && badLink.error.code).toBe('BadLink');
    const ls = joinCode(demo).split('\n');
    ls[1] = ls[1].replace('A24C', 'A24D');
    const badCode = readJoinInput(ls.join('\n'));
    expect(!badCode.ok && badCode.error.code).toBe('BadCheck');
    expect(!badCode.ok && badCode.error instanceof JoinCodeError && badCode.error.line).toBe(2);
    const prose = readJoinInput('please send me the thing');
    expect(!prose.ok && prose.error.code).toBe('NotACode');
    expect(!prose.ok && prose.error.message).toMatch(/link or a join code/);
  });
  test('bad input never throws', () => {
    for (const x of [undefined, null, 5, {}, [], Symbol('x')])
      expect(readJoinInput(x).ok).toBe(false);
  });
});

describe('channel warnings and messages', () => {
  test('no em or en dash in any warning text', () => {
    const texts = Object.values(JOIN_CHANNEL_WARNINGS);
    expect(texts.length).toBe(5);
    for (const t of texts) {
      expect(t).not.toMatch(DASH);
      expect(t.length).toBeGreaterThan(10);
    }
  });
  test('no em or en dash in any error message', () => {
    const ls = joinCode(demo).split('\n');
    const samples: unknown[] = [
      '',
      'hello',
      ls.map((l, i) => (i === 2 ? l.replace('GAXF', 'GAX') : l)).join('\n'),
      ls.map((l, i) => (i === 1 ? l.replace('A24C', 'A24D') : l)).join('\n'),
      ls.map((l, i) => (i === 3 ? l.replace('AQCN', 'AQCU') : l)).join('\n'),
      joinCode(demo).replace(/^1/, '2'),
      ls.slice(0, 5).join('\n'),
      raw([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      raw([...valuesOf(joinCode(demo)).slice(0, -1), 31]),
      5
    ];
    const seen = new Set<string>();
    for (const s of samples) {
      const r = parseJoinCode(s);
      if (!r.ok) {
        seen.add(r.error.code);
        expect(r.error.message).not.toMatch(DASH);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });
});

// A 20,000 character paste of lines that start with the version character. This is the slowest
// shape the reader sees. Measured on Bun 1.4.5 at 30 to 56 ms per run, so 100 ms leaves room.
test('a 20,000 character paste of code-like lines is read within 100 ms', () => {
  const alphabet = JOIN_ALPHABET;
  const lines: string[] = [];
  for (let size = 0, i = 0; size < 20_000; i++) {
    let line = '1';
    for (let j = 1; j < 18; j++) line += alphabet[(i * 7 + j * 3) % 32];
    lines.push(line);
    size += line.length + 1;
  }
  const paste = lines.join('\n').slice(0, 20_000);
  // The best of three runs, so one cold JIT pass does not fail the test.
  let best = Infinity;
  for (let run = 0; run < 3; run++) {
    const started = performance.now();
    const result = parseJoinCode(paste);
    best = Math.min(best, performance.now() - started);
    expect(result.ok).toBe(false);
  }
  expect(best).toBeLessThan(100);
});

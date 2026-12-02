// The typed join code: the pairing bytes written for people to type, read aloud or paste in a chat.
//
// Its constants live here, not in wire.ts. wire.ts is frozen and holds what goes on the wire.
// No byte on the wire changes here: a typed code is another way to write the same pairing bytes
// (docs/protocol.md section 7.1 lists these constants, so the doc is the contract).

import type { Circle } from './envelope';
import { LINK_TOKEN, type LinkError, packCircle, parsePairingLink, unpackCircle } from './circle';
import { CIRCLE_ID_BYTES, CIRCLE_KEY_BYTES, DEVICE_ID_BYTES, PAIRING_NAME_MAX_BYTES } from './wire';

/** Crockford Base32: 0 to 9 and A to Z without I, L, O, U. Check characters use it too. */
export const JOIN_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** First character of every code. Same meaning as `v1.` in a link. */
export const JOIN_VERSION_CHAR = '1';
/** Data characters per line, including the version character on line 1. */
export const JOIN_LINE_CHARS = 16;
/** Shown as groups of this many characters, joined by hyphens. */
export const JOIN_GROUP_CHARS = 4;
/** Every line ends with this many check characters. */
export const JOIN_CHECK_CHARS = 2;
/** Prime. Two characters hold 10 bits, so values 0 to 1020 are used. */
export const JOIN_CHECK_MODULUS = 1021;
/** The weight of the character at position i (0 to 15) is this to the power i + 1, modulo 1021. */
export const JOIN_CHECK_BASE = 456;

const LINE_FULL = JOIN_LINE_CHARS + JOIN_CHECK_CHARS;
const FIXED_BYTES = CIRCLE_ID_BYTES + CIRCLE_KEY_BYTES + DEVICE_ID_BYTES;
const MAX_BYTES = FIXED_BYTES + PAIRING_NAME_MAX_BYTES;
const MAX_LINES = Math.ceil((1 + Math.ceil((MAX_BYTES * 8) / 5)) / JOIN_LINE_CHARS);
// Longer pasted text is never a code. Keeps the reader cheap on huge pastes.
const MAX_INPUT_CHARS = 20_000;

export type JoinCodeErrorCode =
  | 'NotACode'
  | 'BadCharacter'
  | 'WrongLength'
  | 'BadCheck'
  | 'UnsupportedVersion'
  | 'BadSize'
  | 'BadPadding'
  | 'BadContent';

export class JoinCodeError extends Error {
  constructor(
    readonly code: JoinCodeErrorCode,
    message: string,
    /** 1-based line the problem is on, when it belongs to one line. */
    readonly line?: number
  ) {
    super(message);
    this.name = code;
  }
}

export type ParseJoinCodeResult =
  { ok: true; circle: Circle } | { ok: false; error: JoinCodeError };

const fail = (code: JoinCodeErrorCode, message: string, line?: number): ParseJoinCodeResult => ({
  ok: false,
  error: new JoinCodeError(code, message, line)
});

// Reading rules: lower case is fine, I and L read as 1, O reads as 0. U is not in the alphabet.
const VALUE = new Map<string, number>();
[...JOIN_ALPHABET].forEach((c, i) => {
  VALUE.set(c, i);
  VALUE.set(c.toLowerCase(), i);
});
for (const c of 'IiLl') VALUE.set(c, 1);
for (const c of 'Oo') VALUE.set(c, 0);

// Spaces, tabs, hyphens (also the typographic ones chat apps swap in) and zero width marks.
const IGNORED = /[\s\-\u2010-\u2015\u2212\u200b-\u200d\ufeff]/g;
const NEWLINE = /\r\n|[\n\r\u2028\u2029\u0085]/;

// Weights are powers of the base, so they differ and are never 0 modulo the prime. Plain
// positions 1 to 16 would let two typos cancel with small numbers (3 times in 1000), while
// these spread over the whole modulus (4 times in 10000, found by trying every base).
const WEIGHTS: number[] = [];
for (let i = 0, w = 1; i < JOIN_LINE_CHARS; i++) {
  w = (w * JOIN_CHECK_BASE) % JOIN_CHECK_MODULUS;
  WEIGHTS.push(w);
}

/**
 * Weighted sum with a prime modulus, written as two characters. The sum starts from the line
 * number and the number of lines, so a moved, missing or extra line fails too. Any one wrong
 * character changes the sum by weight times change, never 0 modulo the prime. Any swap of two
 * neighbours changes it by weight difference times change, also never 0.
 */
function lineCheck(
  lineIndex: number,
  lineCount: number,
  values: readonly number[]
): [number, number] {
  let sum = lineIndex + 1 + JOIN_LINE_CHARS * lineCount;
  values.forEach((v, i) => (sum += WEIGHTS[i] * (v + 1)));
  const c = sum % JOIN_CHECK_MODULUS;
  return [c >> 5, c & 31];
}

/** Writes the circle as a typed join code: lines of 4 groups of 4, then 2 check characters. */
export function joinCode(circle: Circle): string {
  const bytes = packCircle(circle);
  const values = [JOIN_ALPHABET.indexOf(JOIN_VERSION_CHAR)];
  let acc = 0;
  let bits = 0;
  for (const b of bytes) {
    acc = (acc << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      values.push((acc >> bits) & 31);
    }
    acc &= (1 << bits) - 1;
  }
  if (bits > 0) values.push((acc << (5 - bits)) & 31);

  const lines: string[] = [];
  const lineCount = Math.ceil(values.length / JOIN_LINE_CHARS);
  for (let at = 0; at < values.length; at += JOIN_LINE_CHARS) {
    const part = values.slice(at, at + JOIN_LINE_CHARS);
    const text = part.map((v) => JOIN_ALPHABET[v]).join('');
    const groups = text.match(new RegExp(`.{1,${JOIN_GROUP_CHARS}}`, 'g')) ?? [];
    const check = lineCheck(lines.length, lineCount, part)
      .map((v) => JOIN_ALPHABET[v])
      .join('');
    lines.push(`${groups.join('-')} ${check}`);
  }
  return lines.join('\n');
}

/** True when every line is right for some other number of lines: a line is missing or extra. */
function fitsAnotherLineCount(lines: string[][]): boolean {
  for (let count = 1; count <= MAX_LINES; count++) {
    if (count === lines.length) continue;
    const fits = lines.every((line, i) => {
      const values = line.map((ch) => VALUE.get(ch) ?? -1);
      if (values.length <= JOIN_CHECK_CHARS || values.includes(-1)) return false;
      const data = values.slice(0, -JOIN_CHECK_CHARS);
      const [c1, c2] = lineCheck(i, count, data);
      return values.at(-2) === c1 && values.at(-1) === c2;
    });
    if (fits) return true;
  }
  return false;
}

/** Checks every line, then turns the characters back into bytes. `lines` hold cleaned characters. */
function readLines(lines: string[][]): ParseJoinCodeResult {
  if (VALUE.get(lines[0][0]) !== JOIN_ALPHABET.indexOf(JOIN_VERSION_CHAR))
    return fail('UnsupportedVersion', 'This join code comes from a newer version.');

  const data: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const n = i + 1;
    const values: number[] = [];
    for (const ch of lines[i]) {
      const v = VALUE.get(ch);
      if (v === undefined)
        return fail('BadCharacter', `Line ${n} has a character that is not allowed: ${ch}`, n);
      values.push(v);
    }
    const count = Math.max(values.length - JOIN_CHECK_CHARS, 0);
    const last = i === lines.length - 1;
    if (count < 1) return fail('WrongLength', `Line ${n} is too short`, n);
    if (count > JOIN_LINE_CHARS || (!last && count !== JOIN_LINE_CHARS))
      return fail(
        'WrongLength',
        `Line ${n} has ${count} characters, it should have ${JOIN_LINE_CHARS}${last ? ' or fewer' : ''}`,
        n
      );
    const part = values.slice(0, count);
    const [c1, c2] = lineCheck(i, lines.length, part);
    if (values[count] !== c1 || values[count + 1] !== c2) {
      if (fitsAnotherLineCount(lines))
        return fail('BadSize', 'This code has the wrong number of lines. Is a line missing?');
      return fail('BadCheck', `Line ${n} does not match. Check it again.`, n);
    }
    data.push(...part);
  }

  // The version character is not part of the bytes.
  const chars = data.length - 1;
  const size = Math.floor((chars * 5) / 8);
  if (size < FIXED_BYTES || size > MAX_BYTES || Math.ceil((size * 8) / 5) !== chars)
    return fail('BadSize', 'This code has the wrong number of characters. Is a line missing?');
  const bytes = new Uint8Array(size);
  let acc = 0;
  let bits = 0;
  let o = 0;
  for (let i = 1; i < data.length; i++) {
    acc = ((acc << 5) | data[i]) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes[o++] = (acc >> bits) & 0xff;
    }
  }
  // Leftover bits must be zero, or two different texts would give the same circle.
  if ((acc & ((1 << bits) - 1)) !== 0)
    return fail(
      'BadPadding',
      'The end of this code is not right. Check the last line.',
      lines.length
    );
  const circle = unpackCircle(bytes);
  return circle
    ? { ok: true, circle }
    : fail('BadContent', 'The circle name in this code is not valid text.');
}

/** Cuts one long run of characters into lines of 16 plus the check characters. */
function cut(line: string[]): string[][] {
  const out: string[][] = [];
  for (let at = 0; at < line.length; at += LINE_FULL) out.push(line.slice(at, at + LINE_FULL));
  return out;
}

/**
 * Ways to read a pasted box, best first. The whole box is a code when it starts with a number
 * (the version) and holds a line or more of characters. Otherwise a code is looked for inside
 * the text as a run of full lines, with or without one shorter last line.
 */
function candidates(text: string): string[][][] {
  const lines = text
    .split(NEWLINE)
    .map((l) => Array.from(l.replace(/^\s*(>\s*)+/, '').replace(IGNORED, '')))
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];
  const out: string[][][] = [];
  const total = lines.reduce((n, l) => n + l.length, 0);
  const isDigit = (c: string | undefined) => (VALUE.get(c ?? '') ?? 99) < 10;
  if (isDigit(lines[0][0]) && total >= LINE_FULL)
    out.push(lines.length === 1 ? cut(lines[0]) : lines);

  const startsCode = (l: string[]) => VALUE.get(l[0]) === JOIN_ALPHABET.indexOf(JOIN_VERSION_CHAR);
  for (let a = 0; a < lines.length;) {
    if (lines[a].length !== LINE_FULL) {
      a++;
      continue;
    }
    let b = a;
    while (b < lines.length && lines[b].length === LINE_FULL) b++;
    for (let s = a; s < b; s++) {
      if (!startsCode(lines[s])) continue;
      const run = lines.slice(s, b);
      if (b < lines.length && lines[b].length <= LINE_FULL) out.push([...run, lines[b]]);
      out.push(run);
    }
    a = b;
  }
  return out;
}

/**
 * Reads a typed join code. Never throws. It takes the whole box as the code, or a run of lines
 * inside other text. Spaces and hyphens are ignored. Lines are split at line breaks when there
 * are any. Only the first bad line is reported. `NotACode` means the text did not look like a code.
 */
export function parseJoinCode(input: unknown): ParseJoinCodeResult {
  if (typeof input !== 'string' || input.length > MAX_INPUT_CHARS)
    return fail('NotACode', 'This is not a join code.');
  const tries = candidates(input);
  if (tries.length === 0)
    return fail('NotACode', 'This is not a join code. It starts with the number 1.');
  let first: ParseJoinCodeResult | undefined;
  for (const lines of tries) {
    const r = readLines(lines);
    if (r.ok) return r;
    first ??= r;
  }
  return first!;
}

export type JoinInputResult =
  | { ok: true; circle: Circle; via: 'link' | 'code' }
  | { ok: false; error: LinkError | JoinCodeError };

/**
 * For the "paste a join link or code" box. Tries the link, then the code. When both fail the
 * error comes from the reader whose anchor matched: `v1.` for a link, a leading 1 and full lines
 * for a code. A link wins if both match.
 */
export function readJoinInput(input: unknown): JoinInputResult {
  const link = parsePairingLink(input);
  if (link.ok) return { ok: true, circle: link.circle, via: 'link' };
  if (typeof input === 'string' && LINK_TOKEN.test(input)) return { ok: false, error: link.error };
  const code = parseJoinCode(input);
  if (code.ok) return { ok: true, circle: code.circle, via: 'code' };
  if (code.error.code !== 'NotACode') return { ok: false, error: code.error };
  return {
    ok: false,
    error: new JoinCodeError('NotACode', 'This is not a join link or a join code.')
  };
}

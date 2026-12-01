import { describe, expect, test } from 'bun:test';
import { chunkOps, decodeResponse, BudgetTooSmall } from '../src/codec';
import { open, seal, type Circle } from '../src/envelope';
import { Clock } from '../src/hlc';
import { makeRequest, makeResponse, readPacket } from '../src/packets';
import { Replica } from '../src/replica';
import { MemoryStore } from '../src/store';
import { KIND_REQUEST, KIND_RESPONSE } from '../src/wire';

const circle = (seed: number): Circle => ({
  id: new Uint8Array(8).fill(seed),
  key: new Uint8Array(32).fill(seed + 1),
  name: 'Demo',
  creator: 'aaaaaaaa'
});
const C = circle(1);
const enc = new TextEncoder();

async function make(dev: string) {
  const clock = await Clock.create({ dev, now: () => 1000 });
  return new Replica({ store: new MemoryStore(), deviceId: dev, clock });
}
const key = (i: number) => 'abcdefghjkm'.concat(String(i % 10)).padEnd(12, '0');

describe('envelope', () => {
  test('round trip, compressed and not', async () => {
    const big = enc.encode('x'.repeat(500));
    const small = enc.encode('hi');
    for (const body of [big, small]) {
      const sealed = await seal(C, KIND_RESPONSE, body);
      const r = await open(C, sealed);
      expect(r.ok && r.kind === KIND_RESPONSE && r.body).toEqual(body);
    }
    expect(((await seal(C, KIND_REQUEST, big))[3] & 1) === 1).toBe(true);
    expect((await seal(C, KIND_REQUEST, small))[3]).toBe(0);
  });

  test('typed errors', async () => {
    const sealed = await seal(C, KIND_REQUEST, enc.encode('hello'));
    const code = async (b: unknown, c = C) => {
      const r = await open(c, b);
      return r.ok ? 'ok' : r.error.code;
    };
    const with_ = (i: number, v: number) => {
      const b = sealed.slice();
      b[i] = v;
      return b;
    };
    expect(await code(with_(0, 0))).toBe('BadMagic');
    expect(await code(with_(1, 2))).toBe('UnsupportedVersion');
    expect(await code(with_(2, 9))).toBe('UnknownKind');
    expect(await code(sealed, circle(5))).toBe('WrongCircle');
    expect(await code(sealed, { ...C, key: new Uint8Array(32).fill(9) })).toBe('Tampered');
    expect(await code(with_(30, sealed[30] ^ 1))).toBe('Tampered');
    expect(await code(sealed.slice(0, 35))).toBe('Tampered');
    expect(await code('text')).toBe('Tampered');
    expect(await code(null)).toBe('Tampered');
  });

  test('every single bit flip fails', async () => {
    const sealed = await seal(C, KIND_REQUEST, enc.encode('hello world'));
    for (let bit = 0; bit < sealed.length * 8; bit++) {
      const b = sealed.slice();
      b[bit >> 3] ^= 1 << (bit & 7);
      expect((await open(C, b)).ok).toBe(false);
    }
  });
});

describe('chunking and packets', () => {
  test('chunks fit the budget, hold every op once, and decode', async () => {
    const a = await make('aaaaaaaa');
    for (let i = 0; i < 60; i++)
      await a.write('note', key(i), 'text', `value ${String(i)} ${Math.random()}`);
    const ops = await a.opsSince({});
    const chunks = await chunkOps(C, ops, 300);
    expect(chunks.length).toBeGreaterThan(1);
    const seen: string[] = [];
    for (const [idx, c] of chunks.entries()) {
      expect(c.length).toBeLessThanOrEqual(300);
      const r = await readPacket(C, c);
      if (!r.ok || r.kind !== 'response') throw new Error('bad chunk');
      expect(r.index).toBe(idx);
      expect(r.total).toBe(chunks.length);
      seen.push(...r.ops.map((o) => `${o.dev}:${String(o.seq)}`));
    }
    expect(seen).toEqual(ops.map((o) => `${o.dev}:${String(o.seq)}`));
  });

  test('budget too small, and an empty list gives one chunk', async () => {
    const a = await make('aaaaaaaa');
    await a.write('note', key(1), 'text', 'hello');
    const ops = await a.opsSince({});
    const err = await chunkOps(C, ops, 60).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BudgetTooSmall);
    const one = await chunkOps(C, [], 300);
    expect(one).toHaveLength(1);
    const r = await open(C, one[0]);
    expect(r.ok && decodeResponse(r.body)?.ops).toEqual([]);
  });

  test('B asks, A answers, B ends up with every op', async () => {
    const a = await make('aaaaaaaa');
    const b = await make('bbbbbbbb');
    for (let i = 0; i < 25; i++) await a.write('note', key(i), 'text', `n${String(i)}`);
    await b.write('note', key(99), 'text', 'mine');
    const req = await readPacket(C, await makeRequest(b, C, 5));
    if (!req.ok || req.kind !== 'request') throw new Error('bad request');
    expect(req.sender).toBe('bbbbbbbb');
    for (const chunk of (await makeResponse(a, C, req, 300)).reverse()) {
      const r = await readPacket(C, chunk);
      if (!r.ok || r.kind !== 'response') throw new Error('bad chunk');
      await b.apply(r.ops);
    }
    const have = new Set((await b.opsSince({})).map((o) => `${o.dev}:${String(o.seq)}`));
    for (const o of await a.opsSince({})) expect(have.has(`${o.dev}:${String(o.seq)}`)).toBe(true);
    expect((await b.versionVector()).aaaaaaaa).toBe(25);
  });

  test('readPacket never throws on junk, and flags bad bodies', async () => {
    for (const junk of [null, undefined, 7, 'x', {}, new Uint8Array(0), new Uint8Array(100)]) {
      expect((await readPacket(C, junk)).ok).toBe(false);
    }
    const r = await readPacket(C, await seal(C, KIND_REQUEST, enc.encode('{"a":1}')));
    expect(!r.ok && r.error.name).toBe('BadBody');
  });
});

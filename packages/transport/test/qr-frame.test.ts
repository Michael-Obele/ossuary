import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { BUDGET_QR, BUDGET_QR_LARGE, BUDGET_QR_SMALL } from '@ossuary/core';
import { decodeBase45 } from '../src/base45';
import { PROFILES } from '../src/profiles';
import { ChunkTracker, QrLoop, frameText, parseFrameText, renderQr } from '../src/qr';
import { decodeMatrix } from './helpers/qr-raster';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;
// Rendering and decoding are slow, so Property 4 runs few times.
const RENDER_RUNS = Math.min(RUNS, 10);
const bytes = (max: number) => fc.uint8Array({ minLength: 0, maxLength: max });

test('Property 3: frame text round trips and fits QR version 20 at ECC M', () => {
  fc.assert(
    fc.property(bytes(BUDGET_QR), (e) => {
      const text = frameText(e);
      expect(parseFrameText(text)).toEqual({ ok: true, value: e });
    }),
    { numRuns: RUNS }
  );
  fc.assert(
    fc.property(bytes(BUDGET_QR), (e) => {
      const qr = renderQr(frameText(e), 'M');
      expect(qr.version).toBeLessThanOrEqual(20);
    }),
    { numRuns: RENDER_RUNS }
  );
});

test('the largest qr frame (600 bytes of 0xFF) renders at version 20 or lower', () => {
  const text = frameText(new Uint8Array(BUDGET_QR).fill(0xff));
  const qr = renderQr(text, 'M');
  console.log(`QR version for ${BUDGET_QR} byte frame at ECC M: ${qr.version}`);
  expect(qr.version).toBeLessThanOrEqual(20);
  // Alphanumeric mode: the whole text is in the QR alphanumeric set.
  expect(text).toMatch(/^[0-9A-Z $%*+\-./:]*$/);
});

test('qr-small and qr-large frames render', () => {
  const small = renderQr(frameText(new Uint8Array(BUDGET_QR_SMALL).fill(0xff)), 'M');
  const large = renderQr(frameText(new Uint8Array(BUDGET_QR_LARGE).fill(0xff)), 'L');
  console.log(`QR version: qr-small ${small.version} (M), qr-large ${large.version} (L)`);
  expect(small.version).toBeLessThan(20);
  expect(large.version).toBeLessThanOrEqual(40);
});

test('parseFrameText returns typed errors and never throws', () => {
  expect(parseFrameText('hello')).toEqual({ ok: false, error: 'NotAFrame' });
  expect(parseFrameText('OS1:BB8')).toEqual({ ok: false, error: 'NotAFrame' });
  expect(parseFrameText('BB8.')).toEqual({ ok: false, error: 'NotAFrame' });
  expect(parseFrameText('OS1:b.')).toEqual({ ok: false, error: 'BadEncoding' });
  expect(parseFrameText(42)).toEqual({ ok: false, error: 'NotAFrame' });
  expect(parseFrameText('OS1:BB8..')).toEqual({ ok: false, error: 'BadEncoding' });
  fc.assert(
    fc.property(fc.string(), (s) => void parseFrameText(s)),
    { numRuns: RUNS }
  );
});

test('Property 4: a rendered frame decodes with jsqr to the same text', () => {
  fc.assert(
    fc.property(bytes(BUDGET_QR), (e) => {
      const text = frameText(e);
      expect(decodeMatrix(renderQr(text, 'M').matrix)).toBe(text);
    }),
    { numRuns: RENDER_RUNS }
  );
});

test('jsqr round trip of the largest qr frame', () => {
  const e = new Uint8Array(BUDGET_QR).map((_, i) => (i * 37 + 11) & 0xff);
  const text = frameText(e);
  const qr = renderQr(text, PROFILES.qr.ecc);
  expect(decodeMatrix(qr.matrix)).toBe(text);
  expect(decodeBase45(text.slice(4, -1))).toEqual(e);
});

test('QrLoop yields chunks in order forever', () => {
  const chunks = [Uint8Array.of(1), Uint8Array.of(2), Uint8Array.of(3)];
  const loop = new QrLoop(chunks);
  expect(loop.total).toBe(3);
  expect(loop.index).toBe(-1);
  const seen: number[] = [];
  for (let k = 0; k < 7; k++) {
    seen.push(loop.next()![0]);
    expect(loop.index).toBe(k % 3);
  }
  expect(seen).toEqual([1, 2, 3, 1, 2, 3, 1]);
  loop.reset([Uint8Array.of(9)]);
  expect(loop.total).toBe(1);
  expect(loop.next()).toEqual(Uint8Array.of(9));
  loop.reset([]);
  expect(loop.next()).toBeUndefined();
});

test('Property 5: ChunkTracker is complete iff every index was seen', () => {
  fc.assert(
    fc.property(
      fc
        .integer({ min: 1, max: 12 })
        .chain((n) =>
          fc.tuple(fc.constant(n), fc.array(fc.integer({ min: 0, max: n - 1 }), { maxLength: 40 }))
        ),
      ([n, order]) => {
        const t = new ChunkTracker();
        for (const i of order) t.add('aabbccdd', i, n);
        const distinct = new Set(order).size;
        const p = t.progress;
        expect(p.seen).toBe(distinct);
        expect(p.complete).toBe(distinct === n);
        if (order.length > 0) expect(p.total).toBe(n);
      }
    ),
    { numRuns: RUNS }
  );
});

test('ChunkTracker ignores repeats and bad parts, and resets on a new bundleId', () => {
  const t = new ChunkTracker();
  expect(t.progress).toEqual({ bundleId: '', seen: 0, total: 0, complete: false });
  t.add('a', 0, 2);
  t.add('a', 0, 2);
  t.add('a', 5, 2);
  t.add('a', -1, 2);
  t.add('a', 1, 3);
  expect(t.progress).toEqual({ bundleId: 'a', seen: 1, total: 2, complete: false });
  expect(t.add('a', 1, 2).complete).toBe(true);
  expect(t.add('b', 0, 3)).toEqual({ bundleId: 'b', seen: 1, total: 3, complete: false });
  t.reset();
  expect(t.progress.seen).toBe(0);
});

/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion -- test fakes */
import { describe, expect, test } from 'bun:test';
import { QrLoop, frameText, renderQr } from '@ossuary/transport';
import {
  clampFps,
  gridCells,
  gridSummary,
  matrixPath,
  partLabel,
  prefersReducedMotion,
  viewSize
} from '../src/loop-view';

describe('matrixPath', () => {
  test('draws runs offset by the quiet zone', () => {
    const m = [
      [true, true, false],
      [false, false, true]
    ];
    expect(matrixPath(m, 4)).toBe('M4 4h2v1h-2zM6 5h1v1h-1z');
  });
  test('empty matrix gives an empty path', () => {
    expect(matrixPath([])).toBe('');
  });
  test('area of the path equals the dark module count for a real code', () => {
    const qr = renderQr(frameText(new Uint8Array(40).fill(7)), 'M');
    const dark = qr.matrix.flat().filter(Boolean).length;
    const area = [...matrixPath(qr.matrix).matchAll(/h(\d+)v1/g)].reduce(
      (a, m) => a + Number(m[1]),
      0
    );
    expect(area).toBe(dark);
    expect(viewSize(qr.size)).toBe(qr.size + 8);
  });
});

describe('labels', () => {
  test('part label is 1-based', () => {
    expect(partLabel(1, 4)).toBe('Sending part 2 of 4');
    expect(partLabel(-1, 4)).toBe('Sending part 1 of 4');
    expect(partLabel(0, 0)).toBe('Nothing to send.');
  });
  test('loop cycles through every part and wraps', () => {
    const loop = new QrLoop([new Uint8Array([1]), new Uint8Array([2])]);
    const labels = [0, 1, 2].map(() => (loop.next(), partLabel(loop.index, loop.total)));
    expect(labels).toEqual(['Sending part 1 of 2', 'Sending part 2 of 2', 'Sending part 1 of 2']);
  });
  test('grid summary', () => {
    expect(gridSummary(0, 0)).toBe('Waiting for the first part.');
    expect(gridSummary(2, 5)).toBe('Got 2 of 5. Keep the camera on the code.');
    expect(gridSummary(5, 5)).toBe('Got all 5 parts.');
  });
});

describe('fps and motion', () => {
  test('clampFps', () => {
    expect([clampFps(0, 8), clampFps(99, 8), clampFps(NaN, 8), clampFps(6.4, 8)]).toEqual([
      1, 15, 8, 6
    ]);
  });
  test('reduced motion follows matchMedia', () => {
    const mq = (m: boolean) => ({ matchMedia: () => ({ matches: m }) }) as unknown as Window;
    expect(prefersReducedMotion(mq(true))).toBe(true);
    expect(prefersReducedMotion(mq(false))).toBe(false);
    expect(prefersReducedMotion({} as Window)).toBe(false);
  });
});

describe('gridCells', () => {
  test('marks received parts and ignores a bad total', () => {
    const cells = gridCells(3, (i) => i === 1);
    expect(cells.map((c) => c.filled)).toEqual([false, true, false]);
    expect(cells[1]!.label).toBe('Part 2: received');
    expect(gridCells(-2, () => true)).toEqual([]);
    expect(gridCells(1.5, () => true)).toEqual([]);
  });
});

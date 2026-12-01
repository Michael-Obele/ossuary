import { describe, expect, test } from 'bun:test';
import { SimCluster, defineCollections, type SimStats } from '@ossuary/core';
import * as v from 'valibot';
import { agreement, listRow, parseSeed, shortCheck, tilesFor } from '../src/network-weather';

const stats = (s: Partial<SimStats>): SimStats => ({
  sent: 0,
  dropped: 0,
  duplicated: 0,
  reordered: 0,
  delivered: 0,
  ...s
});

describe('tilesFor', () => {
  test('one tile per sent chunk; a lost chunk is one tile, a duplicated one is two', () => {
    const before = stats({ sent: 2 });
    const after = stats({ sent: 7, dropped: 2, duplicated: 1 });
    const kinds = tilesFor(before, after).map((t) => t.kind);
    expect(kinds.filter((k) => k === 'lost')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'copied')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'moving')).toHaveLength(2);
    expect(kinds).toHaveLength(6);
  });

  test('a reordered chunk is a swap tile, and the rest stay moving', () => {
    const kinds = tilesFor(stats({}), stats({ sent: 3, reordered: 1 })).map((t) => t.kind);
    expect(kinds.filter((k) => k === 'swapped')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'moving')).toHaveLength(2);
  });

  test('a reordered copy does not push the moving count below zero', () => {
    const kinds = tilesFor(stats({}), stats({ sent: 1, duplicated: 1, reordered: 1 })).map(
      (t) => t.kind
    );
    expect(kinds.filter((k) => k === 'moving')).toHaveLength(0);
    expect(kinds).toHaveLength(3);
  });

  test('a duplicate of an unlost chunk is two tiles, not one', () => {
    const kinds = tilesFor(stats({}), stats({ sent: 1, duplicated: 1 })).map((t) => t.kind);
    expect(kinds).toEqual(['copied', 'copied']);
  });

  test('no change gives no tiles', () => {
    expect(tilesFor(stats({ sent: 3 }), stats({ sent: 3 }))).toEqual([]);
  });
});

describe('agreement', () => {
  test('same digests agree, with words and an icon', () => {
    expect(agreement('abc123', 'abc123')).toEqual({
      agree: true,
      text: 'Both devices agree',
      icon: '✓'
    });
  });

  test('different digests differ', () => {
    expect(agreement('abc123', 'def456')).toMatchObject({ agree: false, text: 'Devices differ' });
  });

  test('unknown digests are not a result yet', () => {
    expect(agreement('', '').agree).toBe(false);
  });
});

describe('listRow', () => {
  test('shows a record as collection and plain field text', () => {
    expect(listRow('visits', { name: 'Ada', age: 4 })).toEqual({
      collection: 'visits',
      text: 'name: Ada, age: 4'
    });
  });
});

describe('parseSeed and shortCheck', () => {
  test('accepts whole numbers only', () => {
    expect(parseSeed(' 42 ')).toBe(42);
    expect(parseSeed('4.2')).toBeNull();
    expect(parseSeed('-1')).toBeNull();
    expect(parseSeed('2147483648')).toBeNull();
  });

  test('a check code is the first six characters', () => {
    expect(shortCheck('0123456789abcdef')).toBe('012345');
  });
});

describe('two devices at drop 40, cut, then restored', () => {
  const cols = defineCollections({ visits: { fields: { note: v.string() } } });

  test('they agree once the link is restored', async () => {
    const cluster = await SimCluster.create({ replicas: 2, seed: 7, collections: cols });
    cluster.net.setChaos({ drop: 40, duplicate: 0, reorder: 0 });
    cluster.net.partition([cluster.device(0)], [cluster.device(1)]);
    await cluster.write(0, 'visits', 'a1b2c3d4e5f6', 'note', 'Seen at home');
    await cluster.exchange(0, 1);
    expect(await cluster.converged()).toBe(false);

    cluster.net.heal();
    for (let round = 0; round < 40 && !(await cluster.converged()); round++) {
      await cluster.exchange(0, 1);
      await cluster.exchange(1, 0);
    }
    expect(await cluster.converged()).toBe(true);
  });
});

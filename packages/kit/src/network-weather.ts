import type { SimStats } from '@ossuary/core';

/** One line in a device panel: a record's collection and its fields as text. */
export interface ListRow {
  collection: string;
  text: string;
}

export function listRow(collection: string, fields: Record<string, unknown>): ListRow {
  const text = Object.entries(fields)
    .map(([f, v]) => `${f}: ${String(v)}`)
    .join(', ');
  return { collection, text };
}

/** One record the host app's demo generator makes. */
export interface DemoRecord {
  c: string;
  k: string;
  fields: Record<string, unknown>;
}

/** What one round of exchanges sent, as tiles for the packet strip. */
export type Tile = { kind: 'moving' | 'lost' | 'copied' | 'swapped' };

/**
 * Counter change over one round. A lost chunk is one faded tile, a duplicated chunk is two tiles,
 * and a reordered chunk is one tile drawn as a swap past its neighbour.
 */
export function tilesFor(before: SimStats, after: SimStats): Tile[] {
  const sent = after.sent - before.sent;
  const lost = after.dropped - before.dropped;
  const copied = after.duplicated - before.duplicated;
  const swapped = after.reordered - before.reordered;
  const tiles: Tile[] = [];
  for (let i = 0; i < lost; i++) tiles.push({ kind: 'lost' });
  // A duplicate is sent on top of a chunk that was not lost, so it is counted in `sent - lost`.
  for (let i = 0; i < copied; i++) tiles.push({ kind: 'copied' }, { kind: 'copied' });
  for (let i = 0; i < swapped; i++) tiles.push({ kind: 'swapped' });
  // Reorders can hit a copy, which is not in `sent`, so the plain count can dip below zero.
  for (let i = 0; i < Math.max(0, sent - lost - copied - swapped); i++)
    tiles.push({ kind: 'moving' });
  return tiles;
}

/** The first six characters of a device's digest. Empty until it is known. */
export const shortCheck = (digest: string): string => digest.slice(0, 6);

export interface Agreement {
  agree: boolean;
  text: string;
  icon: string;
}

/** Words and an icon, so the result never rests on colour alone. */
export function agreement(a: string, b: string): Agreement {
  if (a === '' || b === '') return { agree: false, text: 'Checking the devices', icon: '…' };
  if (a === b) return { agree: true, text: 'Both devices agree', icon: '✓' };
  return { agree: false, text: 'Devices differ', icon: '✗' };
}

/** A whole number from 0 to 2^31 - 1, or null when the text is not one. */
export function parseSeed(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n <= 0x7fffffff ? n : null;
}

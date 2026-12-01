import { describe, expect, test } from 'bun:test';
import { BadLink, UnsupportedLinkVersion } from '@ossuary/core';
import { FACE_TO_FACE, lastSeenLabel, leaveAllowed, pairErrorText } from '../src/pair-view';

// A plain object keeps this test from loading the runes module.
const BadName = class extends Error {
  override name = 'BadName';
} as unknown as new () => never;

describe('leaveAllowed', () => {
  test('needs the exact circle name', () => {
    expect(leaveAllowed('Clinic', 'Clinic')).toBe(true);
    expect(leaveAllowed('clinic', 'Clinic')).toBe(false);
    expect(leaveAllowed('Clinic ', 'Clinic')).toBe(false);
    expect(leaveAllowed('', '')).toBe(false);
  });
});

describe('lastSeenLabel', () => {
  test('plain words by age', () => {
    const now = 10_000_000_000;
    expect(lastSeenLabel(undefined, now)).toBe('No changes seen yet');
    expect(lastSeenLabel(now - 5_000, now)).toBe('Just now');
    expect(lastSeenLabel(now - 60_000, now)).toBe('1 minute ago');
    expect(lastSeenLabel(now - 3 * 3_600_000, now)).toBe('3 hours ago');
    expect(lastSeenLabel(now - 2 * 86_400_000, now)).toBe('2 days ago');
    expect(lastSeenLabel(now + 5_000, now)).toBe('Just now');
  });
});

describe('pairErrorText and warning', () => {
  test('every error has a sentence and no dash', () => {
    for (const e of [new BadLink(), new UnsupportedLinkVersion()]) {
      expect(pairErrorText(e).length).toBeGreaterThan(10);
    }
    expect(pairErrorText(new BadName())).toBe('Use a shorter name. Up to 24 letters.');
    expect(pairErrorText(new BadName())).not.toMatch(/byte/i);
    expect(FACE_TO_FACE).toContain('photographs');
    expect(FACE_TO_FACE).not.toMatch(/[\u2013\u2014]/);
  });
});

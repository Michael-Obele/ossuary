import { expect, test } from 'bun:test';
import * as core from '@ossuary/core';
import { PROFILES, profileFor } from '../src/profiles';

test('profiles match protocol section 6', () => {
  expect(PROFILES.qr).toEqual({ name: 'qr', maxSealedBytes: 600, ecc: 'M', fps: 8 });
  expect(PROFILES['qr-small']).toEqual({ name: 'qr-small', maxSealedBytes: 300, ecc: 'M', fps: 6 });
  expect(PROFILES['qr-large']).toEqual({
    name: 'qr-large',
    maxSealedBytes: 900,
    ecc: 'L',
    fps: 10
  });
  expect(PROFILES.sms).toEqual({ name: 'sms', maxSealedBytes: 700 });
  expect(PROFILES.file).toEqual({ name: 'file', maxSealedBytes: 65536 });
});

test('profile values come from wire.ts', () => {
  expect(PROFILES.qr.maxSealedBytes).toBe(core.BUDGET_QR);
  expect(PROFILES['qr-small'].fps).toBe(core.FPS_QR_SMALL);
  expect(PROFILES['qr-large'].maxSealedBytes).toBe(core.BUDGET_QR_LARGE);
  expect(PROFILES.sms.maxSealedBytes).toBe(core.BUDGET_SMS);
  expect(PROFILES.file.maxSealedBytes).toBe(core.BUDGET_FILE);
});

test('profileFor finds known names and returns undefined for others', () => {
  expect(profileFor('qr-large')).toBe(PROFILES['qr-large']);
  expect(profileFor('nope')).toBeUndefined();
  expect(profileFor('toString')).toBeUndefined();
});

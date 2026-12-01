import { describe, expect, test } from 'bun:test';
import { checkDeviceName } from '#lib/device-name.js';

describe('checkDeviceName', () => {
	test('trims spaces and keeps a plain name', () => {
		expect(checkDeviceName('  Amina phone  ')).toEqual({ ok: true, name: 'Amina phone' });
	});

	test('refuses an empty or spaces-only name with a plain message', () => {
		const r = checkDeviceName('   ');
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error).toBe('Type a name for this device.');
	});

	test('accepts exactly 24 bytes and refuses 25', () => {
		expect(checkDeviceName('a'.repeat(24)).ok).toBe(true);
		expect(checkDeviceName('a'.repeat(25)).ok).toBe(false);
	});

	test('counts UTF-8 bytes, so accented letters use more room', () => {
		// 12 characters of 2 bytes each is 24 bytes: allowed. 13 is 26 bytes: refused.
		expect(checkDeviceName('é'.repeat(12)).ok).toBe(true);
		expect(checkDeviceName('é'.repeat(13)).ok).toBe(false);
	});
});

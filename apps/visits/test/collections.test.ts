import { expect, test } from 'bun:test';
import { checkField } from '@ossuary/core';
import { collections } from '#lib/collections.js';

const ok = (c: string, f: string, x: unknown) => checkField(collections, c, f, x).ok;

test('visit is immutable and lists required fields', () => {
	expect(collections.visit.immutable).toBe(true);
	expect(collections.patient.immutable).toBe(false);
	expect(collections.visit.required).not.toContain('muacMm');
	expect(collections.patient.required).not.toContain('phone');
});

test('patient field limits', () => {
	expect(ok('patient', 'name', 'Ada')).toBe(true);
	expect(ok('patient', 'name', '')).toBe(false);
	expect(ok('patient', 'name', 'é'.repeat(51))).toBe(false); // 102 bytes
	expect(ok('patient', 'sex', 'x')).toBe(false);
	expect(ok('patient', 'birthDate', '2999-01-01')).toBe(false);
	expect(ok('patient', 'birthDate', '2020-02-30')).toBe(false);
	expect(ok('patient', 'birthDate', '2020-02-28')).toBe(true);
	expect(ok('patient', 'phone', '123')).toBe(false);
	expect(ok('patient', 'phone', '+234 803 000 0000')).toBe(false);
	expect(ok('patient', 'phone', '+2348030000')).toBe(true);
});

test('visit field limits', () => {
	expect(ok('visit', 'weightKg', 0.4)).toBe(false);
	expect(ok('visit', 'weightKg', 12.34)).toBe(false);
	expect(ok('visit', 'weightKg', 12.3)).toBe(true);
	expect(ok('visit', 'tempC', 43.1)).toBe(false);
	expect(ok('visit', 'muacMm', 59)).toBe(false);
	expect(ok('visit', 'muacMm', 120.5)).toBe(false);
	expect(ok('visit', 'muacMm', 120)).toBe(true);
	expect(ok('visit', 'symptoms', ['fever', 'cough'])).toBe(true);
	expect(ok('visit', 'symptoms', ['fever', 'fever'])).toBe(false);
	expect(ok('visit', 'symptoms', ['nope'])).toBe(false);
	expect(ok('visit', 'notes', 'a'.repeat(160))).toBe(true);
	expect(ok('visit', 'notes', 'a'.repeat(161))).toBe(false);
	expect(ok('visit', 'at', new Date(Date.now() + 2 * 86_400_000).toISOString())).toBe(false);
	expect(ok('visit', 'at', new Date().toISOString())).toBe(true);
});

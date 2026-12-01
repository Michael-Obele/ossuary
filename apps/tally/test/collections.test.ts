import { expect, test } from 'bun:test';
import { checkField } from '@ossuary/core';
import { collections } from '#lib/collections.js';

const ok = (c: string, f: string, x: unknown) => checkField(collections, c, f, x).ok;

test('entry is immutable and customerId is not a required field', () => {
	expect(collections.entry.immutable).toBe(true);
	expect(collections.entry.required).not.toContain('customerId');
	expect(collections.customer.immutable).toBe(false);
});

test('entry amounts are integer kobo within limits', () => {
	expect(ok('entry', 'amountKobo', 150_000)).toBe(true);
	expect(ok('entry', 'amountKobo', 0)).toBe(false);
	expect(ok('entry', 'amountKobo', 1.5)).toBe(false);
	expect(ok('entry', 'amountKobo', 100_000_000_000)).toBe(false);
	expect(ok('entry', 'type', 'sale_card')).toBe(false);
});

test('text limits count UTF-8 bytes', () => {
	expect(ok('customer', 'name', 'é'.repeat(50))).toBe(true); // 100 bytes
	expect(ok('customer', 'name', 'é'.repeat(51))).toBe(false); // 102 bytes
	expect(ok('entry', 'item', 'a'.repeat(61))).toBe(false);
	expect(ok('customer', 'note', 'a'.repeat(81))).toBe(false);
	expect(ok('_circle', 'currency', 'XYZ')).toBe(false);
	expect(ok('_circle', 'currency', 'NGN')).toBe(true);
});

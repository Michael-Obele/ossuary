import { describe, expect, test } from 'bun:test';
import { hasNoRecords } from '#lib/views.js';

describe('hasNoRecords', () => {
	test('true only when there are no customers and no entries', () => {
		expect(hasNoRecords(0, 0)).toBe(true);
	});

	test('false when either list has a record', () => {
		expect(hasNoRecords(1, 0)).toBe(false);
		expect(hasNoRecords(0, 1)).toBe(false);
	});
});

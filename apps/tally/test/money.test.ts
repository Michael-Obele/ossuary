import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { toKobo, sumKobo, formatMoney } from '#lib/money.js';
import { CURRENCIES, MAX_KOBO } from '#lib/collections.js';

// Property 1: Integer money
// Validates: Requirements 1.2, 4.3
test('Property 1: decimal text with at most two places becomes the exact integer kobo', () => {
	fc.assert(
		fc.property(
			fc.integer({ min: 0, max: 999_999_999 }),
			fc.integer({ min: 0, max: 99 }),
			fc.boolean(),
			(naira, kobo, withKobo) => {
				const text = withKobo ? `${naira}.${String(kobo).padStart(2, '0')}` : `${naira}`;
				const expected = naira * 100 + (withKobo ? kobo : 0);
				expect(toKobo(text)).toBe(expected === 0 ? null : expected);
			}
		)
	);
});

test('Property 1: sums of integer kobo are exact', () => {
	fc.assert(
		fc.property(fc.array(fc.integer({ min: 1, max: MAX_KOBO }), { maxLength: 200 }), (xs) => {
			const exact = xs.reduce((a, b) => a + BigInt(b), 0n);
			expect(BigInt(sumKobo(xs))).toBe(exact);
		})
	);
});

test('toKobo rejects zero, negatives, extra decimals, commas and letters', () => {
	for (const bad of ['', '0', '0.00', '-5', '1.234', '1,500', '12a', '.5', '5.', '100000000000']) {
		expect(toKobo(bad)).toBeNull();
	}
	expect(toKobo('1500')).toBe(150_000);
	expect(toKobo('1500.5')).toBe(150_050);
	expect(toKobo(' 0.01 ')).toBe(1);
});

test('formatMoney uses en-NG and the chosen currency', () => {
	const ngn = formatMoney(150_050, 'NGN');
	expect(ngn).toContain('1,500.50');
	expect(formatMoney(150_050, 'USD')).not.toBe(ngn);
});

test('formatMoney shows the amount with two decimals for every circle currency', () => {
	const shown = CURRENCIES.map((code) => formatMoney(150_050, code));
	for (const text of shown) expect(text).toContain('1,500.50');
	expect(new Set(shown).size).toBe(CURRENCIES.length);
});

test('formatMoney keeps the naira sign for NGN', () => {
	expect(formatMoney(100, 'NGN')).toContain('₦');
});

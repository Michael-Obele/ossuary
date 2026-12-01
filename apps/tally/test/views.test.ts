import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import type { Entry } from '#lib/ledger.js';
import { balanceWording, customerRows, matchesName, newestFirst } from '#lib/views.js';

const entry = (over: Partial<Entry>): Entry => ({
	key: 'e1',
	type: 'sale_credit',
	amountKobo: 1000,
	at: '2026-11-27T08:00:00.000Z',
	voided: false,
	...over
});

test('customers sort by amount owed, largest first, ties by name', () => {
	const customers = [
		{ key: 'a', name: 'Zainab' },
		{ key: 'b', name: 'Adaeze' },
		{ key: 'c', name: 'Musa' }
	];
	const entries = [
		entry({ key: '1', customerId: 'a', amountKobo: 500 }),
		entry({ key: '2', customerId: 'b', amountKobo: 500 }),
		entry({ key: '3', customerId: 'c', amountKobo: 9000 })
	];
	expect(customerRows(customers, entries).map((r) => r.name)).toEqual(['Musa', 'Adaeze', 'Zainab']);
});

test('a voided credit sale does not raise a customer in the order', () => {
	const customers = [
		{ key: 'a', name: 'Ada' },
		{ key: 'b', name: 'Bola' }
	];
	const entries = [
		entry({ key: '1', customerId: 'a', amountKobo: 9000, voided: true }),
		entry({ key: '2', customerId: 'b', amountKobo: 100 })
	];
	expect(customerRows(customers, entries)[0]?.name).toBe('Bola');
});

test('paid-ahead wording shows the absolute amount', () => {
	expect(balanceWording(-50_000, 'NGN')).toBe('Paid ahead: ₦500.00');
	expect(balanceWording(0, 'NGN')).toBe('Nothing owed');
	expect(balanceWording(125_050, 'NGN')).toBe('Owes ₦1,250.50');
});

test('search ignores case and surrounding spaces; an empty query matches all', () => {
	expect(matchesName('Adaeze Obi', '  OBI ')).toBe(true);
	expect(matchesName('Adaeze Obi', 'musa')).toBe(false);
	expect(matchesName('Adaeze Obi', '')).toBe(true);
});

test('newest first does not change its input', () => {
	const input = [
		entry({ key: 'old', at: '2026-11-26T08:00:00.000Z' }),
		entry({ key: 'new', at: '2026-11-27T08:00:00.000Z' })
	];
	expect(newestFirst(input).map((e) => e.key)).toEqual(['new', 'old']);
	expect(input.map((e) => e.key)).toEqual(['old', 'new']);
});

// Supports Property 2 (owed is derived): the order of rows always follows the owed amount.
test('for any entries, rows are sorted by owed amount, largest first', () => {
	fc.assert(
		fc.property(
			fc.array(
				fc.record({
					customer: fc.constantFrom('a', 'b', 'c', 'd'),
					type: fc.constantFrom('sale_credit', 'payment'),
					amountKobo: fc.integer({ min: 1, max: 1_000_000 }),
					voided: fc.boolean()
				}),
				{ maxLength: 40 }
			),
			(rows) => {
				const entries = rows.map((r, i) => entry({ key: `e${i}`, customerId: r.customer, ...r }));
				const customers = ['a', 'b', 'c', 'd'].map((key) => ({ key, name: key }));
				const owed = customerRows(customers, entries).map((r) => r.owedKobo);
				return owed.every((v, i) => i === 0 || (owed[i - 1] ?? 0) >= v);
			}
		),
		{ numRuns: 200 }
	);
});

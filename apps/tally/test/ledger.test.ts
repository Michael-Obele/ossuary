import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { owed, todayTotals, localDay, type Entry } from '#lib/ledger.js';
import { ENTRY_TYPES } from '#lib/collections.js';

const DAY_START = new Date(2026, 10, 27).getTime();
const DAY_END = new Date(2026, 10, 28).getTime();

const entryArb: fc.Arbitrary<Entry> = fc.record({
	key: fc.constant('e00000000000'),
	type: fc.constantFrom(...ENTRY_TYPES),
	amountKobo: fc.integer({ min: 1, max: 1_000_000 }),
	customerId: fc.constantFrom('c1', 'c2', 'c3'),
	item: fc.constant(''),
	// Spread across the day, the day before and the day after.
	at: fc
		.integer({ min: DAY_START - 2 * 86_400_000, max: DAY_END + 86_400_000 })
		.map((t) => new Date(t).toISOString()),
	voided: fc.boolean()
});

const sumWhere = (xs: Entry[], pred: (e: Entry) => boolean) =>
	xs.filter(pred).reduce((a, e) => a + BigInt(e.amountKobo), 0n);

// Property 2: Owed is derived
// Validates: Requirements 3.2, 2.4
test('Property 2: owed equals credit sales minus payments over non-voided entries', () => {
	fc.assert(
		fc.property(
			fc.array(entryArb, { maxLength: 60 }),
			fc.constantFrom('c1', 'c2', 'c3'),
			(es, c) => {
				const mine = (e: Entry) => e.customerId === c && !e.voided;
				const want =
					sumWhere(es, (e) => mine(e) && e.type === 'sale_credit') -
					sumWhere(es, (e) => mine(e) && e.type === 'payment');
				expect(BigInt(owed(c, es))).toBe(want);
			}
		)
	);
});

test('Property 2: voiding an entry changes owed by exactly its amount', () => {
	fc.assert(
		fc.property(fc.array(entryArb, { minLength: 1, maxLength: 60 }), fc.nat(), (es, pick) => {
			const i = pick % es.length;
			const target = es[i];
			if (!target.customerId || target.voided) return;
			const voided = es.map((e, j) => (j === i ? { ...e, voided: true } : e));
			const before = owed(target.customerId, es);
			const after = owed(target.customerId, voided);
			const delta = target.type === 'sale_credit' ? -target.amountKobo : target.amountKobo;
			if (target.type !== 'sale_credit' && target.type !== 'payment') {
				expect(after).toBe(before);
			} else {
				expect(after - before).toBe(delta);
			}
		})
	);
});

test('Property 2: owed does not depend on entry order', () => {
	fc.assert(
		fc.property(fc.array(entryArb, { maxLength: 60 }), (es) => {
			expect(owed('c1', [...es].reverse())).toBe(owed('c1', es));
		})
	);
});

// Property 3: Today totals
// Validates: Requirements 2.1, 2.4
test('Property 3: net, cash in and the day window hold for any entries', () => {
	fc.assert(
		fc.property(fc.array(entryArb, { maxLength: 80 }), (es) => {
			const t = todayTotals(es, DAY_START, DAY_END);
			expect(t.cashIn).toBe(t.cashSales + t.payments);
			expect(t.net).toBe(t.cashIn - t.expenses);
			const inDay = (e: Entry) => {
				const ms = Date.parse(e.at);
				return !e.voided && ms >= DAY_START && ms < DAY_END;
			};
			expect(BigInt(t.creditGiven)).toBe(sumWhere(es, (e) => inDay(e) && e.type === 'sale_credit'));
			expect(BigInt(t.cashSales)).toBe(sumWhere(es, (e) => inDay(e) && e.type === 'sale_cash'));
			expect(BigInt(t.expenses)).toBe(sumWhere(es, (e) => inDay(e) && e.type === 'expense'));
			expect(BigInt(t.payments)).toBe(sumWhere(es, (e) => inDay(e) && e.type === 'payment'));
		})
	);
});

test('Property 3: credit sales never count as cash and voided entries never count', () => {
	const base = {
		key: 'e00000000000',
		customerId: 'c1',
		item: '',
		voided: false,
		at: new Date(DAY_START + 1000).toISOString()
	};
	const es: Entry[] = [
		{ ...base, type: 'sale_credit', amountKobo: 500 },
		{ ...base, type: 'sale_cash', amountKobo: 300, voided: true },
		{ ...base, type: 'sale_cash', amountKobo: 200 }
	];
	const t = todayTotals(es, DAY_START, DAY_END);
	expect(t.cashIn).toBe(200);
	expect(t.creditGiven).toBe(500);
	expect(t.net).toBe(200);
});

test('localDay gives a window of one local calendar day', () => {
	const now = new Date(2026, 10, 27, 15, 30);
	const { start, end } = localDay(now);
	expect(start).toBe(new Date(2026, 10, 27).getTime());
	expect(end).toBe(new Date(2026, 10, 28).getTime());
});

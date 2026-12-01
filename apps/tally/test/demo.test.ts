import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { checkField } from '@ossuary/core';
import { collections } from '#lib/collections.js';
import { DEMO_CUSTOMERS, DEMO_ENTRIES, generateTallyDemo } from '#lib/demo.js';

const NOW = new Date('2026-11-27T09:00:00Z');
const valid = (c: string, fields: Record<string, unknown>) =>
	Object.entries(fields).every(([f, v]) => checkField(collections, c, f, v).ok);

// Property 5: Demo determinism and validity
// Validates: Requirements 5.1
test('Property 5: same seed and date give identical output', async () => {
	await fc.assert(
		fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
			const a = await generateTallyDemo(seed, NOW);
			const b = await generateTallyDemo(seed, NOW);
			expect(JSON.stringify(a)).toBe(JSON.stringify(b));
		}),
		{ numRuns: 20 }
	);
});

test('Property 5: every record passes its schema and no timestamp is in the future', async () => {
	await fc.assert(
		fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
			const demo = await generateTallyDemo(seed, NOW);
			for (const c of demo.customers) expect(valid('customer', c.fields)).toBe(true);
			for (const e of demo.entries) {
				expect(valid('entry', e.fields)).toBe(true);
				expect(Date.parse(e.fields.at)).toBeLessThanOrEqual(NOW.getTime());
			}
		}),
		{ numRuns: 20 }
	);
});

test('Property 5: payments and credit sales name an existing customer; no amount is zero', async () => {
	await fc.assert(
		fc.asyncProperty(fc.integer({ min: 0, max: 1_000_000 }), async (seed) => {
			const demo = await generateTallyDemo(seed, NOW);
			const keys = new Set(demo.customers.map((c) => c.key));
			for (const e of demo.entries) {
				expect(e.fields.amountKobo).toBeGreaterThan(0);
				if (e.fields.type === 'sale_credit' || e.fields.type === 'payment') {
					expect(keys.has(e.fields.customerId ?? '')).toBe(true);
				} else {
					expect(e.fields.customerId).toBeUndefined();
				}
			}
		}),
		{ numRuns: 20 }
	);
});

test('demo has the shape from the spec: 12 customers, 90 entries, three owing over 10,000 naira', async () => {
	const demo = await generateTallyDemo(2026, NOW);
	expect(demo.customers.length).toBe(DEMO_CUSTOMERS);
	expect(demo.entries.length).toBe(DEMO_ENTRIES);
	const owed = new Map<string, number>();
	for (const e of demo.entries) {
		const id = e.fields.customerId;
		if (!id) continue;
		const sign = e.fields.type === 'sale_credit' ? 1 : -1;
		owed.set(id, (owed.get(id) ?? 0) + sign * e.fields.amountKobo);
	}
	const big = [...owed.values()].filter((kobo) => kobo > 1_000_000).length;
	expect(big).toBeGreaterThanOrEqual(3);
});

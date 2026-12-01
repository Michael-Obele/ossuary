import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { Clock, MemoryStore, Replica, newRecordKey } from '@ossuary/core';
import { collections, ENTRY_TYPES } from '#lib/collections.js';
import { owed } from '#lib/ledger.js';
import { toEntry } from '#lib/records.js';

const NOW = Date.now();
const CUSTOMERS = ['c00000000001', 'c00000000002', 'c00000000003'];

async function device(dev: string): Promise<Replica> {
	const clock = await Clock.create({ dev, now: () => NOW });
	return new Replica({ store: new MemoryStore(), deviceId: dev, clock, collections });
}

const writeArb = fc.record({
	side: fc.constantFrom(0, 1),
	type: fc.constantFrom(...ENTRY_TYPES),
	customer: fc.constantFrom(...CUSTOMERS),
	amountKobo: fc.integer({ min: 1, max: 500_000 })
});

// Property 4: Sync equality
// Validates: Requirements 6.3
test('Property 4: after a full exchange both replicas agree on owed for every customer', async () => {
	await fc.assert(
		fc.asyncProperty(fc.array(writeArb, { maxLength: 30 }), async (writes) => {
			const replicas = [await device('aaaaaaaa'), await device('bbbbbbbb')];
			const at = new Date(NOW - 1000).toISOString();
			for (const w of writes) {
				await replicas[w.side].writeRecord('entry', newRecordKey(), {
					type: w.type,
					amountKobo: w.amountKobo,
					at,
					voided: false,
					...(w.type === 'sale_credit' || w.type === 'payment' ? { customerId: w.customer } : {})
				});
			}

			// Each side sends what the other lacks, both computed before either side applies.
			const [a, b] = replicas;
			const vvA = await a.versionVector();
			const vvB = await b.versionVector();
			await b.apply(await a.opsSince(vvB));
			await a.apply(await b.opsSince(vvA));

			const ea = (await a.records('entry')).map(toEntry);
			const eb = (await b.records('entry')).map(toEntry);
			expect(ea).toHaveLength(writes.length);
			expect(eb).toHaveLength(writes.length);
			for (const c of CUSTOMERS) {
				expect(owed(c, eb)).toBe(owed(c, ea));
			}
		}),
		{ numRuns: 100 }
	);
});

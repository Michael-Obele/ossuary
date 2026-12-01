import { expect, test } from 'bun:test';
import { Clock, ImmutableError, MemoryStore, Replica, newRecordKey } from '@ossuary/core';
import { collections } from '#lib/collections.js';
import { owed } from '#lib/ledger.js';
import { toEntry } from '#lib/records.js';

async function device(): Promise<Replica> {
	const dev = 'aaaaaaaa';
	const clock = await Clock.create({ dev, now: () => Date.now() });
	return new Replica({ store: new MemoryStore(), deviceId: dev, clock, collections });
}

const CUSTOMER = 'c00000000001';

test('a void is accepted on an immutable entry; the amount stays fixed', async () => {
	const r = await device();
	const key = newRecordKey();
	const at = new Date().toISOString();
	await r.writeRecord('entry', key, {
		type: 'sale_credit',
		amountKobo: 50_000,
		customerId: CUSTOMER,
		at
	});
	expect(owed(CUSTOMER, (await r.records('entry')).map(toEntry))).toBe(50_000);

	// Voiding changes only the late `voided` field.
	await r.write('entry', key, 'voided', true);
	const [after] = (await r.records('entry')).map(toEntry);
	expect(after.voided).toBe(true);
	expect(after.amountKobo).toBe(50_000);
	expect(owed(CUSTOMER, [after])).toBe(0);
});

test('rewriting the amount of an entry is refused', async () => {
	const r = await device();
	const key = newRecordKey();
	await r.writeRecord('entry', key, {
		type: 'expense',
		amountKobo: 1000,
		at: new Date().toISOString()
	});
	let caught: unknown;
	try {
		await r.write('entry', key, 'amountKobo', 2000);
	} catch (e) {
		caught = e;
	}
	expect(caught).toBeInstanceOf(ImmutableError);
});

import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { Clock, ImmutableError, MemoryStore, Replica } from '@ossuary/core';
import { collections, SYMPTOMS } from '#lib/collections.js';
import { toVisit } from '#lib/records.js';
import { parseOneDecimal, validateVisit, visitFields } from '#lib/visit-form.js';
import { voidVisit } from '#lib/visits.js';

const AT = new Date().toISOString();

async function replica() {
	const clock = await Clock.create({ dev: 'aaaaaaaa', now: () => Date.now() });
	return new Replica({ store: new MemoryStore(), deviceId: 'aaaaaaaa', clock, collections });
}

const tenths = (lo: number, hi: number) =>
	fc.integer({ min: lo * 10, max: hi * 10 }).map((n) => n / 10);

const FIELDS = ['weightKg', 'tempC', 'muacMm', 'symptoms', 'notes', 'referred', 'at'];

const visitArb = fc.record({
	at: fc.constant(new Date(Date.now() - 1000).toISOString()),
	weightKg: tenths(1, 100),
	tempC: tenths(35, 42),
	muacMm: fc.integer({ min: 60, max: 250 }),
	symptoms: fc.uniqueArray(fc.constantFrom(...SYMPTOMS)),
	notes: fc.string({ maxLength: 40 }),
	referred: fc.boolean()
});

// Property 3: a visit is written once. Only `voided` may be written later.
// Validates: Requirements 2.4, 2.6
test('Property 3: saved visit fields cannot change, voiding twice leaves one value', async () => {
	await fc.assert(
		fc.asyncProperty(visitArb, visitArb, fc.constantFrom(...FIELDS), async (a, b, field) => {
			const r = await replica();
			const fields = { patientId: 'p1', ...a };
			await r.writeRecord('visit', 'v00000000001', fields);
			const before = await r.records('visit');

			// Any second write to another field is rejected and changes nothing.
			const err = await r
				.write('visit', 'v00000000001', field, (b as Record<string, unknown>)[field])
				.catch((e: unknown) => e);
			expect(err).toBeInstanceOf(ImmutableError);
			expect(await r.records('visit')).toEqual(before);

			// Voiding twice: still one record, same fields, voided true.
			await voidVisit(r, 'v00000000001');
			await voidVisit(r, 'v00000000001');
			const after = await r.records('visit');
			expect(after).toHaveLength(1);
			const v = toVisit(after[0]);
			expect(v.voided).toBe(true);
			expect({ ...v, voided: false, key: '' }).toEqual({
				...toVisit(before[0]),
				voided: false,
				key: ''
			});
		}),
		{ numRuns: 100 }
	);
});

test('visit form: decimals, MUAC only when asked, notes limit', () => {
	expect(parseOneDecimal('12,5')).toBe(12.5);
	expect(parseOneDecimal('12.55')).toBeNull();
	expect(parseOneDecimal('abc')).toBeNull();
	const d = { weight: '8', temp: '38.2', muac: '', symptoms: [], notes: '', referred: false };
	expect(validateVisit(d, false)).toEqual({});
	expect(validateVisit(d, true).muac).toBeDefined();
	expect(validateVisit({ ...d, notes: 'é'.repeat(81) }, false).notes).toBeDefined();
	expect(validateVisit({ ...d, weight: '', temp: '50' }, false)).toHaveProperty('weight');
	expect(visitFields({ ...d, muac: '120' }, 'p1', AT, true).muacMm).toBe(120);
	expect(visitFields({ ...d, muac: '120' }, 'p1', AT, false)).not.toHaveProperty('muacMm');
});

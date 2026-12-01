import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import {
	ageLabel,
	ageMonths,
	followUpKeys,
	fold,
	highTemp,
	muacBand,
	searchPatients,
	type VisitLike
} from '#lib/rules.js';

const RUNS = { numRuns: 200 };

// Property 1: MUAC bands
test('property 1: muac band follows the WHO cut-offs inside 6 to 59 months', () => {
	fc.assert(
		fc.property(fc.integer({ min: 60, max: 250 }), fc.integer({ min: 0, max: 200 }), (mm, m) => {
			const band = muacBand(mm, m);
			if (m < 6 || m > 59) return band === null;
			return band === (mm < 115 ? 'severe' : mm < 125 ? 'moderate' : 'normal');
		}),
		RUNS
	);
});

test('muac edges and age window', () => {
	expect(muacBand(114, 12)).toBe('severe');
	expect(muacBand(115, 12)).toBe('moderate');
	expect(muacBand(124, 12)).toBe('moderate');
	expect(muacBand(125, 12)).toBe('normal');
	expect(muacBand(100, 5)).toBeNull();
	expect(muacBand(100, 6)).toBe('severe');
	expect(muacBand(100, 59)).toBe('severe');
	expect(muacBand(100, 60)).toBeNull();
});

test('age and temperature helpers', () => {
	expect(ageMonths('2023-05-20', '2025-08-19')).toBe(26);
	expect(ageMonths('2023-05-20', '2025-08-20')).toBe(27);
	expect(ageLabel(27)).toBe('2 y 3 m');
	expect(ageLabel(8)).toBe('8 m');
	expect(ageLabel(24)).toBe('2 y');
	expect(highTemp(37.9)).toBe(false);
	expect(highTemp(38.0)).toBe(true);
});

const visitArb = fc.record({
	patientId: fc.constantFrom('p1', 'p2', 'p3', 'p4'),
	at: fc.integer({ min: 0, max: 40 }).map((d) => `2026-01-${String(d + 1).padStart(2, '0')}`),
	referred: fc.boolean(),
	voided: fc.boolean()
});

// Property 4: Follow up filter. Distinct dates make "most recent" unambiguous.
test('property 4: follow up is exactly patients whose latest non-voided visit is referred', () => {
	fc.assert(
		fc.property(
			fc.uniqueArray(visitArb, { selector: (x) => `${x.patientId}|${x.at}`, maxLength: 30 }),
			(visits: VisitLike[]) => {
				const got = followUpKeys(visits);
				for (const id of ['p1', 'p2', 'p3', 'p4']) {
					const mine = visits.filter((x) => x.patientId === id && !x.voided);
					const newest = mine.reduce<VisitLike | null>((a, b) => (!a || b.at > a.at ? b : a), null);
					if (got.has(id) !== (newest?.referred === true)) return false;
				}
				return true;
			}
		),
		RUNS
	);
});

const patientArb = fc.record({
	key: fc.string({ minLength: 1, maxLength: 6 }),
	name: fc.string({ maxLength: 12 }),
	village: fc.string({ maxLength: 12 })
});

// Property 5: Search
test('property 5: every result matches and no match is missing', () => {
	fc.assert(
		fc.property(
			fc.array(patientArb, { maxLength: 20 }),
			fc.string({ maxLength: 4 }),
			(list, query) => {
				const res = searchPatients(list, query);
				const q = fold(query.trim());
				const matches = (p: (typeof list)[number]) =>
					fold(p.name).includes(q) || fold(p.village).includes(q);
				return res.every(matches) && list.filter(matches).length === res.length;
			}
		),
		RUNS
	);
});

test('search ignores case and accents', () => {
	const list = [
		{ key: 'a', name: 'Adéwálé Ojo', village: 'Ikeja' },
		{ key: 'b', name: 'Bola', village: 'Ìbàdàn' }
	];
	expect(searchPatients(list, 'ADEWALE').map((p) => p.key)).toEqual(['a']);
	expect(searchPatients(list, 'ibadan').map((p) => p.key)).toEqual(['b']);
});

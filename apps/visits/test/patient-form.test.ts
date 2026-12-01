import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { ageMonths } from '#lib/rules.js';
import { birthDateFor, validatePatient, type PatientDraft } from '#lib/patient-form.js';
import { lastVisitDates, sortByActivity, type Patient, type Visit } from '#lib/records.js';

const good: PatientDraft = {
	name: 'Ada Obi',
	sex: 'f',
	years: '2',
	months: '3',
	village: 'Ikoyi',
	phone: ''
};

test('age entry round trips through birthDate', () => {
	const day = fc
		.date({ min: new Date('2000-01-01'), max: new Date('2040-12-31'), noInvalidDate: true })
		.map((d) => d.toISOString().slice(0, 10));
	fc.assert(
		fc.property(day, fc.nat(100), fc.nat(11), (today, y, m) => {
			expect(ageMonths(birthDateFor(y, m, today), today)).toBe(y * 12 + m);
		}),
		{ numRuns: 300 }
	);
});

test('a good draft has no errors; bad fields get their own message', () => {
	expect(validatePatient(good)).toEqual({});
	const e = validatePatient({
		...good,
		name: ' ',
		sex: '',
		months: '12',
		village: '',
		phone: 'abc'
	});
	expect(Object.keys(e).sort()).toEqual(['months', 'name', 'phone', 'sex', 'village']);
	expect(validatePatient({ ...good, years: '', months: '' }).years).toBeDefined();
	expect(validatePatient({ ...good, years: '', months: '5' })).toEqual({});
	expect(validatePatient({ ...good, name: 'é'.repeat(51) }).name).toBeDefined();
});

const visit = (patientId: string, at: string, voided = false): Visit => ({
	key: at + patientId,
	patientId,
	at,
	weightKg: 5,
	tempC: 37,
	symptoms: [],
	notes: '',
	referred: false,
	voided
});
const p = (key: string, name: string): Patient => ({
	key,
	name,
	sex: 'f',
	birthDate: '2020-01-01',
	village: 'v',
	phone: ''
});

test('list sorts by newest non-voided visit, no-visit patients last', () => {
	const last = lastVisitDates([
		visit('a', '2026-11-01T10:00:00Z'),
		visit('b', '2026-11-05T10:00:00Z'),
		visit('b', '2026-11-09T10:00:00Z', true)
	]);
	expect(last.get('b')).toBe('2026-11-05');
	const sorted = sortByActivity([p('c', 'Zed'), p('a', 'Amy'), p('b', 'Bo'), p('d', 'Abe')], last);
	expect(sorted.map((x) => x.key)).toEqual(['b', 'a', 'd', 'c']);
});

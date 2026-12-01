import * as v from 'valibot';
import { defineCollections, maxBytes } from '@ossuary/core';

export const SYMPTOMS = [
	'fever',
	'cough',
	'diarrhoea',
	'vomiting',
	'rash',
	'pain',
	'fast_breathing',
	'not_feeding'
] as const;
export type Symptom = (typeof SYMPTOMS)[number];

const DAY_MS = 86_400_000;

const oneDecimal = (n: number): boolean => Math.abs(n * 10 - Math.round(n * 10)) < 1e-6;

/** `YYYY-MM-DD` that is a real calendar day and not after today (UTC). */
const pastDate = v.pipe(
	v.string(),
	v.isoDate(),
	v.check((s) => new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), 'Not a real date'),
	v.check((s) => s <= new Date().toISOString().slice(0, 10), 'Date cannot be in the future')
);

/** ISO 8601 UTC instant, at most one day ahead of now (clocks drift). */
const instant = v.pipe(
	v.string(),
	v.isoTimestamp(),
	v.check((s) => Date.parse(s) <= Date.now() + DAY_MS, 'Time cannot be more than a day ahead')
);

const text = (maxChars: number, bytes?: number) =>
	bytes
		? v.pipe(v.string(), v.minLength(1), v.maxLength(maxChars), maxBytes(bytes))
		: v.pipe(v.string(), v.minLength(1), v.maxLength(maxChars));

export const PHONE_PATTERN = /^[+0-9 ]{7,16}$/;

const patientFields = {
	name: text(60, 100),
	sex: v.picklist(['f', 'm']),
	birthDate: pastDate,
	village: text(40),
	phone: v.pipe(v.string(), v.regex(PHONE_PATTERN))
};

const visitFields = {
	patientId: v.pipe(v.string(), v.minLength(1)),
	at: instant,
	weightKg: v.pipe(v.number(), v.minValue(0.5), v.maxValue(200), v.check(oneDecimal)),
	tempC: v.pipe(v.number(), v.minValue(30), v.maxValue(43), v.check(oneDecimal)),
	muacMm: v.pipe(v.number(), v.integer(), v.minValue(60), v.maxValue(250)),
	symptoms: v.pipe(
		v.array(v.picklist(SYMPTOMS)),
		v.maxLength(SYMPTOMS.length),
		v.check((a) => new Set(a).size === a.length, 'Each symptom once')
	),
	notes: v.pipe(v.string(), maxBytes(160)),
	referred: v.boolean(),
	voided: v.boolean()
};

// phone and muacMm are optional: left out of `required`, so a record without them is complete.
export const collections = defineCollections({
	patient: {
		fields: patientFields,
		required: ['name', 'sex', 'birthDate', 'village']
	},
	visit: {
		fields: visitFields,
		required: ['patientId', 'at', 'weightKg', 'tempC', 'symptoms', 'notes', 'referred'],
		immutable: true
	}
});

export const NOTES_MAX_BYTES = 160;

import { NOTES_MAX_BYTES, SYMPTOMS, type Symptom } from '#lib/collections.js';

export interface VisitDraft {
	weight: string;
	temp: string;
	muac: string;
	symptoms: Symptom[];
	notes: string;
	referred: boolean;
}
export type VisitErrors = Partial<Record<'weight' | 'temp' | 'muac' | 'notes', string>>;

export const SYMPTOM_LABELS: Record<Symptom, string> = {
	fever: 'Fever',
	cough: 'Cough',
	diarrhoea: 'Diarrhoea',
	vomiting: 'Vomiting',
	rash: 'Rash',
	pain: 'Pain',
	fast_breathing: 'Fast breathing',
	not_feeding: 'Not feeding'
};

export const noteBytes = (s: string): number => new TextEncoder().encode(s).length;

/** A plain number with at most one decimal. Accepts a comma as the point. Otherwise null. */
export function parseOneDecimal(s: string): number | null {
	const t = s.trim().replace(',', '.');
	if (!/^\d{1,3}(\.\d)?$/.test(t)) return null;
	return Number(t);
}

const inRange = (n: number | null, lo: number, hi: number): n is number =>
	n !== null && n >= lo && n <= hi;

/** Messages say what to fix. `needsMuac` is true for children 6 to 59 months. */
export function validateVisit(d: VisitDraft, needsMuac: boolean): VisitErrors {
	const e: VisitErrors = {};
	if (!inRange(parseOneDecimal(d.weight), 0.5, 200)) e.weight = 'Enter weight from 0.5 to 200 kg.';
	if (!inRange(parseOneDecimal(d.temp), 30, 43)) e.temp = 'Enter temperature from 30 to 43 °C.';
	if (needsMuac || d.muac.trim()) {
		const m = /^\d{2,3}$/.test(d.muac.trim()) ? Number(d.muac) : null;
		if (!inRange(m, 60, 250)) e.muac = 'Enter MUAC from 60 to 250 mm.';
	}
	if (noteBytes(d.notes) > NOTES_MAX_BYTES) e.notes = 'Notes are too long. Cut some words.';
	return e;
}

/** Fields for `writeRecord`. Call only when `validateVisit` found no errors. */
export function visitFields(
	d: VisitDraft,
	patientId: string,
	at: string,
	withMuac: boolean
): Record<string, unknown> {
	const f: Record<string, unknown> = {
		patientId,
		at,
		weightKg: parseOneDecimal(d.weight),
		tempC: parseOneDecimal(d.temp),
		symptoms: SYMPTOMS.filter((s) => d.symptoms.includes(s)),
		notes: d.notes,
		referred: d.referred
	};
	if (withMuac && d.muac.trim()) f.muacMm = Number(d.muac);
	return f;
}

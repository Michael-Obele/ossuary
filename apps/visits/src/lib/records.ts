import type { RecordView } from '@ossuary/core';
import type { Symptom } from '#lib/collections.js';

export interface Patient {
	key: string;
	name: string;
	sex: 'f' | 'm';
	birthDate: string;
	village: string;
	phone: string;
}

export interface Visit {
	key: string;
	patientId: string;
	at: string;
	weightKg: number;
	tempC: number;
	muacMm?: number;
	symptoms: Symptom[];
	notes: string;
	referred: boolean;
	voided: boolean;
}

const str = (x: unknown): string => (typeof x === 'string' ? x : '');

// Records are checked by the schemas when written or applied, so these only read fields.
export const toPatient = (r: RecordView): Patient => ({
	key: r.key,
	name: str(r.fields.name),
	sex: r.fields.sex === 'm' ? 'm' : 'f',
	birthDate: str(r.fields.birthDate),
	village: str(r.fields.village),
	phone: str(r.fields.phone)
});

export const toVisit = (r: RecordView): Visit => ({
	key: r.key,
	patientId: str(r.fields.patientId),
	at: str(r.fields.at),
	weightKg: Number(r.fields.weightKg),
	tempC: Number(r.fields.tempC),
	muacMm: typeof r.fields.muacMm === 'number' ? r.fields.muacMm : undefined,
	symptoms: Array.isArray(r.fields.symptoms) ? (r.fields.symptoms as Symptom[]) : [],
	notes: str(r.fields.notes),
	referred: r.fields.referred === true,
	voided: r.fields.voided === true
});

/** Newest first. */
export const newestFirst = <T extends { at: string }>(list: readonly T[]): T[] =>
	[...list].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

/** Date (YYYY-MM-DD) of the newest non-voided visit of each patient. */
export function lastVisitDates(visits: readonly Visit[]): Map<string, string> {
	const out = new Map<string, string>();
	for (const v of visits) {
		if (v.voided) continue;
		const day = v.at.slice(0, 10);
		const cur = out.get(v.patientId);
		if (!cur || day > cur) out.set(v.patientId, day);
	}
	return out;
}

/** Newest activity first; patients with no visit come last, by name. */
export function sortByActivity(
	patients: readonly Patient[],
	last: ReadonlyMap<string, string>
): Patient[] {
	return [...patients].sort((a, b) => {
		const la = last.get(a.key) ?? '';
		const lb = last.get(b.key) ?? '';
		if (la !== lb) return la < lb ? 1 : -1;
		return a.name.localeCompare(b.name) || (a.key < b.key ? -1 : 1);
	});
}

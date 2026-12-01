// Pure rules from docs/data-model.md. No clock reads: callers pass dates in.

export interface VisitLike {
	patientId: string;
	at: string;
	referred: boolean;
	voided?: boolean;
}
export interface PatientLike {
	key: string;
	name: string;
	village: string;
}

export type MuacBand = 'severe' | 'moderate' | 'normal';

/** Whole months from `birthDate` to `at` (both `YYYY-MM-DD` or ISO). Never negative. */
export function ageMonths(birthDate: string, at: string): number {
	const [by, bm, bd] = birthDate.slice(0, 10).split('-').map(Number);
	const [ay, am, ad] = at.slice(0, 10).split('-').map(Number);
	const months = (ay - by) * 12 + (am - bm) - (ad < bd ? 1 : 0);
	return Math.max(0, months);
}

/** "2 y 3 m", "2 y", "8 m". */
export function ageLabel(months: number): string {
	const y = Math.floor(months / 12);
	const m = months % 12;
	if (y === 0) return `${m} m`;
	return m === 0 ? `${y} y` : `${y} y ${m} m`;
}

/** WHO cut-offs, children 6 to 59 months only. Anyone else gets no band. */
export function muacBand(muacMm: number, months: number): MuacBand | null {
	if (months < 6 || months > 59) return null;
	if (muacMm < 115) return 'severe';
	if (muacMm < 125) return 'moderate';
	return 'normal';
}

export const highTemp = (tempC: number): boolean => tempC >= 38.0;

/** Patient keys whose newest non-voided visit is referred. Ties on `at` go to the later list entry. */
export function followUpKeys(visits: readonly VisitLike[]): Set<string> {
	const latest = new Map<string, VisitLike>();
	for (const vis of visits) {
		if (vis.voided) continue;
		const cur = latest.get(vis.patientId);
		if (!cur || vis.at >= cur.at) latest.set(vis.patientId, vis);
	}
	return new Set([...latest].filter(([, vis]) => vis.referred).map(([id]) => id));
}

export const isFollowUp = (patientKey: string, visits: readonly VisitLike[]): boolean =>
	followUpKeys(visits).has(patientKey);

/** Lower case, accents stripped. */
export const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Patients whose name or village contains the query, ignoring case and accents. */
export function searchPatients<T extends PatientLike>(list: readonly T[], query: string): T[] {
	const q = fold(query.trim());
	if (!q) return [...list];
	return list.filter((p) => fold(p.name).includes(q) || fold(p.village).includes(q));
}

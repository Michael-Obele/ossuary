import { PHONE_PATTERN } from '#lib/collections.js';

export interface PatientDraft {
	name: string;
	sex: '' | 'f' | 'm';
	years: string;
	months: string;
	village: string;
	phone: string;
}
export type PatientErrors = Partial<Record<keyof PatientDraft, string>>;

const bytes = (s: string): number => new TextEncoder().encode(s).length;
const whole = (s: string): number | null => (/^\d{1,3}$/.test(s.trim()) ? Number(s) : null);

/** `today` minus years and months, as YYYY-MM-DD (UTC). The day is cut back to fit a short month. */
export function birthDateFor(years: number, months: number, today: string): string {
	const [y, m, d] = today.split('-').map(Number);
	const total = y * 12 + (m - 1) - (years * 12 + months);
	const by = Math.floor(total / 12);
	const bm = total - by * 12;
	const last = new Date(Date.UTC(by, bm + 1, 0)).getUTCDate();
	const pad = (n: number, w = 2) => String(n).padStart(w, '0');
	return `${pad(by, 4)}-${pad(bm + 1)}-${pad(Math.min(d, last))}`;
}

/** Messages say what to fix. Empty result means the draft is good. */
export function validateName(name: string): string | undefined {
	const t = name.trim();
	if (!t) return 'Enter a name.';
	if (t.length > 60 || bytes(t) > 100) return 'Use a shorter name.';
}
export const validateVillage = (village: string): string | undefined =>
	!village.trim()
		? 'Enter a village.'
		: village.trim().length > 40
			? 'Use a shorter village name.'
			: undefined;
export const validatePhone = (phone: string): string | undefined =>
	phone.trim() && !PHONE_PATTERN.test(phone.trim())
		? 'Use 7 to 16 digits, spaces or a plus sign.'
		: undefined;

export function validatePatient(d: PatientDraft): PatientErrors {
	const e: PatientErrors = {};
	const set = <K extends keyof PatientDraft>(k: K, msg: string | undefined) => {
		if (msg) e[k] = msg;
	};
	set('name', validateName(d.name));
	if (!d.sex) e.sex = 'Choose female or male.';
	const y = whole(d.years || '0');
	const m = whole(d.months || '0');
	if (y === null || y > 120) e.years = 'Enter years from 0 to 120.';
	if (m === null || m > 11) e.months = 'Enter months from 0 to 11.';
	if (!e.years && !e.months && !d.years.trim() && !d.months.trim())
		e.years = 'Enter the age in years, months, or both.';
	set('village', validateVillage(d.village));
	set('phone', validatePhone(d.phone));
	return e;
}

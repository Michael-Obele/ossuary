import { MAX_KOBO } from '#lib/collections.js';

// Whole naira, optionally followed by a dot and one or two decimals. No commas, no sign.
const NAIRA = /^(\d{1,11})(?:\.(\d{1,2}))?$/;

/** Naira text to integer kobo. Null unless the text is a positive amount with at most two decimals. */
export function toKobo(text: string): number | null {
	const m = NAIRA.exec(text.trim());
	if (!m) return null;
	const kobo = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
	return kobo >= 1 && kobo <= MAX_KOBO ? kobo : null;
}

// shortcut: plain number sum, exact up to 2^53 kobo (about 90,000 entries at the largest amount).
// Upgrade to BigInt if a single customer can reach that many entries.
export const sumKobo = (values: readonly number[]): number =>
	values.reduce((total, kobo) => total + kobo, 0);

/** Display only. Sums never pass through this. */
export const formatMoney = (kobo: number, currency: string): string =>
	new Intl.NumberFormat('en-NG', { style: 'currency', currency }).format(kobo / 100);

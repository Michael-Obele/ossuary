import { owed, type Entry } from '#lib/ledger.js';
import { formatMoney } from '#lib/money.js';
import type { Customer } from '#lib/records.js';

export interface CustomerRow extends Customer {
	owedKobo: number;
}

/** Every customer with what they owe, largest debt first. Ties sort by name. */
export function customerRows(
	customers: readonly Customer[],
	entries: readonly Entry[]
): CustomerRow[] {
	return customers
		.map((c) => ({ ...c, owedKobo: owed(c.key, entries) }))
		.sort((a, b) => b.owedKobo - a.owedKobo || a.name.localeCompare(b.name));
}

/** Case-blind, space-trimmed substring match. An empty query matches every name. */
export const matchesName = (name: string, query: string): boolean =>
	name.toLowerCase().includes(query.trim().toLowerCase());

/** Plain balance wording. A negative balance is credit the customer already paid in. */
export function balanceWording(owedKobo: number, currency: string): string {
	if (owedKobo > 0) return `Owes ${formatMoney(owedKobo, currency)}`;
	if (owedKobo < 0) return `Paid ahead: ${formatMoney(-owedKobo, currency)}`;
	return 'Nothing owed';
}

/** Newest first. Returns a new array; the input is not changed. */
export const newestFirst = (entries: readonly Entry[]): Entry[] =>
	[...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

/** True when the circle holds no customers and no entries at all, so Today can offer demo data. */
export const hasNoRecords = (customerCount: number, entryCount: number): boolean =>
	customerCount === 0 && entryCount === 0;

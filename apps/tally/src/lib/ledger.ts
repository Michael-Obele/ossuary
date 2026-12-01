import { sumKobo } from '#lib/money.js';
import type { EntryType } from '#lib/collections.js';

/** One entry as the app reads it. Written once; only `voided` changes later. */
export interface Entry {
	key: string;
	type: EntryType;
	amountKobo: number;
	customerId?: string;
	item?: string;
	at: string;
	voided: boolean;
}

export interface Totals {
	cashSales: number;
	payments: number;
	cashIn: number;
	creditGiven: number;
	expenses: number;
	net: number;
}

const counted = (e: Entry): boolean => !e.voided;

const sumOf = (entries: readonly Entry[], type: EntryType): number =>
	sumKobo(entries.filter((e) => e.type === type).map((e) => e.amountKobo));

/** Owed is derived on every read and never stored. A negative value means the customer paid ahead. */
export function owed(customerId: string, entries: readonly Entry[]): number {
	const mine = entries.filter((e) => counted(e) && e.customerId === customerId);
	return sumOf(mine, 'sale_credit') - sumOf(mine, 'payment');
}

/** Local calendar day that contains `now`, as epoch milliseconds. `end` is exclusive. */
export function localDay(now: Date): { start: number; end: number } {
	const y = now.getFullYear();
	const m = now.getMonth();
	const d = now.getDate();
	return { start: new Date(y, m, d).getTime(), end: new Date(y, m, d + 1).getTime() };
}

/** Totals for entries whose instant falls in [dayStart, dayEnd). Credit sales are not cash. */
export function todayTotals(entries: readonly Entry[], dayStart: number, dayEnd: number): Totals {
	const today = entries.filter((e) => {
		const t = Date.parse(e.at);
		return counted(e) && t >= dayStart && t < dayEnd;
	});
	const cashSales = sumOf(today, 'sale_cash');
	const payments = sumOf(today, 'payment');
	const expenses = sumOf(today, 'expense');
	const cashIn = cashSales + payments;
	return {
		cashSales,
		payments,
		cashIn,
		creditGiven: sumOf(today, 'sale_credit'),
		expenses,
		net: cashIn - expenses
	};
}

/** A credit sale and a payment must name a customer. Other types must not. */
export const needsCustomer = (type: EntryType): boolean =>
	type === 'sale_credit' || type === 'payment';

import { ENTRY_TYPES, type EntryType } from '#lib/collections.js';
import { needsCustomer } from '#lib/ledger.js';
import { toKobo, formatMoney } from '#lib/money.js';

export interface EntryDraft {
	type: EntryType;
	amount: string;
	customerId: string;
	item: string;
}
export type EntryErrors = Partial<Record<'amount' | 'customer' | 'item' | 'name', string>>;

export const TYPE_LABELS: Record<EntryType, string> = {
	sale_cash: 'Cash sale',
	sale_credit: 'Credit sale',
	payment: 'Payment received',
	expense: 'Expense'
};

// Keep in step with the `entry` item limit in docs/data-model.md.
export const ITEM_MAX_BYTES = 60;
export const NAME_MAX_BYTES = 100;

export const TYPE_OPTIONS = ENTRY_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] }));

const bytes = (s: string): number => new TextEncoder().encode(s).length;

/** Messages say what to fix. Amount text must be a positive naira amount with at most two decimals. */
export function validateEntry(d: EntryDraft): EntryErrors {
	const e: EntryErrors = {};
	if (toKobo(d.amount) === null) e.amount = 'Enter an amount in naira, like 1500 or 1500.50.';
	if (needsCustomer(d.type) && !d.customerId) e.customer = 'Choose a customer for this entry.';
	if (bytes(d.item) > ITEM_MAX_BYTES) e.item = 'The item name is too long. Cut some words.';
	return e;
}

/** A new customer needs a name of 1 to 60 characters, at most 100 bytes. */
export function validateName(name: string): string | undefined {
	const n = name.trim();
	if (n.length === 0) return 'Type the customer name.';
	if (n.length > 60 || bytes(n) > NAME_MAX_BYTES) return 'The name is too long. Cut some letters.';
	return undefined;
}

/** Fields for writeRecord. Call only when validateEntry found no errors. */
export function entryFields(d: EntryDraft, at: string): Record<string, unknown> {
	const f: Record<string, unknown> = {
		type: d.type,
		amountKobo: toKobo(d.amount),
		at
	};
	if (needsCustomer(d.type)) f.customerId = d.customerId;
	if (d.item.trim()) f.item = d.item.trim();
	return f;
}

/** A payment larger than what the customer owes needs a confirmation before it is saved. */
export const isOverpayment = (type: EntryType, kobo: number, owedKobo: number): boolean =>
	type === 'payment' && kobo > owedKobo;

export const savedMessage = (type: EntryType, kobo: number, currency: string): string =>
	`Saved: ${TYPE_LABELS[type]} ${formatMoney(kobo, currency)}`;

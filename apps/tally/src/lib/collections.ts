import * as v from 'valibot';
import { defineCollections, maxBytes } from '@ossuary/core';

export const ENTRY_TYPES = ['sale_cash', 'sale_credit', 'payment', 'expense'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const CURRENCIES = ['NGN', 'GHS', 'KES', 'ZAR', 'USD', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Largest amount one entry can hold: 99,999,999,999 kobo (about 1 billion naira). */
export const MAX_KOBO = 99_999_999_999;

const DAY_MS = 86_400_000;

/** ISO 8601 UTC instant, at most one day ahead of now (clocks drift). */
const instant = v.pipe(
	v.string(),
	v.isoTimestamp(),
	v.check((s) => Date.parse(s) <= Date.now() + DAY_MS, 'Time cannot be more than a day ahead')
);

export const PHONE_PATTERN = /^[+0-9 ]{7,16}$/;

const customerFields = {
	name: v.pipe(v.string(), v.minLength(1), v.maxLength(60), maxBytes(100)),
	phone: v.pipe(v.string(), v.regex(PHONE_PATTERN)),
	note: v.pipe(v.string(), maxBytes(80))
};

const entryFields = {
	type: v.picklist(ENTRY_TYPES),
	amountKobo: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_KOBO)),
	// Required for sale_credit and payment only. The form enforces that rule; the schema cannot.
	customerId: v.pipe(v.string(), v.minLength(1)),
	item: v.pipe(v.string(), maxBytes(60)),
	at: instant,
	voided: v.boolean()
};

// phone, note, item and customerId are optional: left out of `required`.
export const collections = defineCollections({
	customer: {
		fields: customerFields,
		required: ['name']
	},
	entry: {
		fields: entryFields,
		required: ['type', 'amountKobo', 'at'],
		immutable: true
	},
	_circle: {
		fields: { currency: v.picklist(CURRENCIES) },
		required: ['currency']
	}
});

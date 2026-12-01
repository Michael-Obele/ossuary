import { ossuary } from '#lib/ossuary.js';
import { CURRENCIES, type Currency } from '#lib/collections.js';
import type { RecordView } from '@ossuary/core';

// Made once at module load: the Ossuary refreshes them after every write.
export const customers = ossuary.live('customer');
export const entries = ossuary.live('entry');
export const circles = ossuary.live('_circle');

export const loadAll = (): Promise<unknown> =>
	Promise.all([customers.refresh(), entries.refresh(), circles.refresh()]);

/** The circle's currency. Naira until Settings sets another one. */
export const currencyOf = (records: readonly RecordView[]): Currency => {
	const code = records[0]?.fields.currency;
	return CURRENCIES.find((c) => c === code) ?? 'NGN';
};

import type { RecordView } from '@ossuary/core';
import type { EntryType } from '#lib/collections.js';
import type { Entry } from '#lib/ledger.js';

const str = (x: unknown): string | undefined => (typeof x === 'string' ? x : undefined);

// Records are checked by the schemas when written or applied, so these only read fields.
export const toEntry = (r: RecordView): Entry => ({
	key: r.key,
	type: r.fields.type as EntryType,
	amountKobo: Number(r.fields.amountKobo),
	customerId: str(r.fields.customerId),
	item: str(r.fields.item),
	at: String(r.fields.at),
	voided: r.fields.voided === true
});

export interface Customer {
	key: string;
	name: string;
}

export const toCustomer = (r: RecordView): Customer => ({
	key: r.key,
	name: String(r.fields.name)
});

import { newRecordKey } from '@ossuary/core';
import { ossuary } from '#lib/ossuary.js';
import { entryFields, type EntryDraft } from '#lib/entry-form.js';

/** One write per entry. The record is never edited afterwards except for `voided`. */
export const saveEntry = (d: EntryDraft, at: string): Promise<unknown> =>
	ossuary.replica.writeRecord('entry', newRecordKey(), entryFields(d, at));

/** Customers are never removed. A void keeps the entry visible, greyed out, and stops it counting. */
export const voidEntry = (key: string): Promise<unknown> =>
	ossuary.replica.write('entry', key, 'voided', true);

export const addCustomer = (name: string): Promise<string> => {
	const key = newRecordKey();
	return ossuary.replica.writeRecord('customer', key, { name: name.trim() }).then(() => key);
};

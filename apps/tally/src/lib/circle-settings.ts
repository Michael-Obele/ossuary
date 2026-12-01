import { ossuary } from '#lib/ossuary.js';
import type { Currency } from '#lib/collections.js';

// One currency record per circle. A fixed key means every device writes the same record,
// so the last write wins on sync.
export const CIRCLE_KEY = '000000000000';

export const setCurrency = (code: Currency): Promise<unknown> =>
	ossuary.replica.writeRecord('_circle', CIRCLE_KEY, { currency: code });

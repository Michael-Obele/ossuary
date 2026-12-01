import type { Replica } from '@ossuary/core';

/** Voiding is a new write of `voided`. The saved fields are never touched. */
export const voidVisit = (replica: Pick<Replica, 'write'>, key: string) =>
	replica.write('visit', key, 'voided', true);

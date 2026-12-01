import { ossuary } from '#lib/ossuary.js';

// Made once at module load: the Ossuary refreshes them after every write.
export const patients = ossuary.live('patient');
export const visits = ossuary.live('visit');

export const loadAll = (): Promise<unknown> => Promise.all([patients.refresh(), visits.refresh()]);

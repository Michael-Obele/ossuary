import { Ossuary, demoDbName, isDemoMode } from '@ossuary/kit';
import { collections } from '#lib/collections.js';

export const APP = 'tally';
export const DB_NAME = 'ossuary-tally';

/** The one Ossuary instance for the app. The layout calls `initOssuary()` once. */
export const ossuary = new Ossuary();

let started: Promise<void> | undefined;
export const initOssuary = (): Promise<void> =>
	(started ??= ossuary.init(
		// Demo mode keeps its records in a second store, so the real one never holds demo data.
		isDemoMode(globalThis.localStorage, APP) ? demoDbName(DB_NAME) : DB_NAME,
		collections
	));

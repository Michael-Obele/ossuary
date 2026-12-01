import { Ossuary } from '@ossuary/kit';
import { collections } from '#lib/collections.js';

export const DB_NAME = 'ossuary-visits';

/** The one Ossuary instance for the app. The layout calls `initOssuary()` once. */
export const ossuary = new Ossuary();

let started: Promise<void> | undefined;
export const initOssuary = (): Promise<void> => (started ??= ossuary.init(DB_NAME, collections));

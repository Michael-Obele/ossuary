import { PAIRING_NAME_MAX_BYTES } from '@ossuary/core';

export type DeviceNameCheck = { ok: true; name: string } | { ok: false; error: string };

/** Trims the typed name and checks it against the sync limit, which counts UTF-8 bytes. */
export const checkDeviceName = (raw: string): DeviceNameCheck => {
	const name = raw.trim();
	if (name === '') return { ok: false, error: 'Type a name for this device.' };
	if (new TextEncoder().encode(name).length > PAIRING_NAME_MAX_BYTES) {
		return {
			ok: false,
			error: `This name is too long. Keep it under ${PAIRING_NAME_MAX_BYTES} characters. Accents and emoji take more room, so use fewer.`
		};
	}
	return { ok: true, name };
};

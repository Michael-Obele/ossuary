import { BUNDLE_ID_HEX_LENGTH, DEVICE_ID_BYTES, ID_ALPHABET, RECORD_KEY_LENGTH } from './wire';

const hex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** 12 chars from the 32-letter alphabet, 5 bits each (60 bits). */
export function newRecordKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(RECORD_KEY_LENGTH));
  // 256 is a multiple of 32, so masking adds no bias.
  return Array.from(bytes, (b) => ID_ALPHABET[b & 31]).join('');
}

/** 4 random bytes as 8 lowercase hex chars. */
export function newDeviceId(): string {
  return hex(crypto.getRandomValues(new Uint8Array(DEVICE_ID_BYTES)));
}

/** 8 lowercase hex chars. */
export function newBundleId(): string {
  return hex(crypto.getRandomValues(new Uint8Array(BUNDLE_ID_HEX_LENGTH / 2)));
}

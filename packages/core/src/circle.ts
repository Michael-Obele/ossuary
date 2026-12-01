import { fromBase64Url, toBase64Url } from './b64u';
import type { Circle } from './envelope';
import {
  CIRCLE_ID_BYTES,
  CIRCLE_KEY_BYTES,
  DEVICE_ID_BYTES,
  DEVICE_ID_HEX_LENGTH,
  PAIRING_NAME_MAX_BYTES,
  PAIRING_PREFIX
} from './wire';

export type LinkErrorCode = 'BadLink' | 'UnsupportedVersion';

export class LinkError extends Error {
  constructor(
    readonly code: LinkErrorCode,
    message: string
  ) {
    super(message);
    this.name = code;
  }
}
export class BadLink extends LinkError {
  constructor() {
    super('BadLink', 'This is not a valid join link.');
  }
}
export class UnsupportedLinkVersion extends LinkError {
  constructor() {
    super('UnsupportedVersion', 'This join link comes from a newer version.');
  }
}

export type ParseLinkResult = { ok: true; circle: Circle } | { ok: false; error: LinkError };

const enc = new TextEncoder();
const FIXED = CIRCLE_ID_BYTES + CIRCLE_KEY_BYTES + DEVICE_ID_BYTES;
const hex = (b: Uint8Array): string =>
  Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/** Makes a new circle. The caller made the mistake if the name is too long, so this throws. */
export function createCircle(name: string, deviceId: string): Circle {
  if (enc.encode(name).length > PAIRING_NAME_MAX_BYTES)
    throw new RangeError(`Circle name is longer than ${PAIRING_NAME_MAX_BYTES} bytes.`);
  if (!new RegExp(`^[0-9a-f]{${DEVICE_ID_HEX_LENGTH}}$`).test(deviceId))
    throw new RangeError('deviceId must be 8 lowercase hex characters.');
  return {
    id: crypto.getRandomValues(new Uint8Array(CIRCLE_ID_BYTES)),
    key: crypto.getRandomValues(new Uint8Array(CIRCLE_KEY_BYTES)),
    name,
    creator: deviceId
  };
}

/** `<origin>/join#v1.<base64url(id | key | creator | name)>`. */
export function pairingLink(circle: Circle, origin: string): string {
  const nameBytes = enc.encode(circle.name);
  const out = new Uint8Array(FIXED + nameBytes.length);
  out.set(circle.id, 0);
  out.set(circle.key, CIRCLE_ID_BYTES);
  for (let i = 0; i < DEVICE_ID_BYTES; i++)
    out[CIRCLE_ID_BYTES + CIRCLE_KEY_BYTES + i] = parseInt(
      circle.creator.slice(i * 2, i * 2 + 2),
      16
    );
  out.set(nameBytes, FIXED);
  return `${origin.replace(/\/+$/, '')}/join#${PAIRING_PREFIX}${toBase64Url(out)}`;
}

const TOKEN = /(?<![A-Za-z0-9_-])v(\d+)\.([A-Za-z0-9_-]+)/;

/** Accepts a full link, a bare fragment (`v1.…` or `#v1.…`), or text containing one. Never throws. */
export function parsePairingLink(input: unknown): ParseLinkResult {
  const bad = (): ParseLinkResult => ({ ok: false, error: new BadLink() });
  if (typeof input !== 'string') return bad();
  // Prefer text after '#' so a stray "v1." earlier in a sentence is not picked.
  const hash = input.indexOf('#');
  const m = (hash >= 0 ? TOKEN.exec(input.slice(hash + 1)) : null) ?? TOKEN.exec(input);
  if (!m) return bad();
  if (m[1] !== '1') return { ok: false, error: new UnsupportedLinkVersion() };
  const bytes = fromBase64Url(m[2]);
  if (!bytes || bytes.length < FIXED || bytes.length > FIXED + PAIRING_NAME_MAX_BYTES) return bad();
  let name: string;
  try {
    name = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(FIXED));
  } catch {
    return bad();
  }
  return {
    ok: true,
    circle: {
      id: bytes.slice(0, CIRCLE_ID_BYTES),
      key: bytes.slice(CIRCLE_ID_BYTES, CIRCLE_ID_BYTES + CIRCLE_KEY_BYTES),
      name,
      creator: hex(bytes.subarray(CIRCLE_ID_BYTES + CIRCLE_KEY_BYTES, FIXED))
    }
  };
}

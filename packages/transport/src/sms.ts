import { decodeB64u, encodeB64u } from './base64url';

const PREFIX = 'OSS1.';
const SUFFIX = '.';

export type SmsError = 'BadEncoding';
export type SmsResult = { ok: true; value: Uint8Array[] } | { ok: false; error: SmsError };

/** Base64url without padding uses only A-Z a-z 0-9 - _, all GSM-7 basic. */
export function smsText(envelope: Uint8Array): string {
  return PREFIX + encodeB64u(envelope) + SUFFIX;
}

export function smsParts(text: string): number {
  return text.length <= 160 ? 1 : Math.ceil(text.length / 153);
}

/** Never throws. Strips all whitespace, then reads every OSS1.<body>. in order. */
export function parseSmsText(pasted: unknown): SmsResult {
  if (typeof pasted !== 'string') return { ok: false, error: 'BadEncoding' };
  const compact = pasted.replace(/\s+/g, '');
  const value: Uint8Array[] = [];
  for (const m of compact.matchAll(/OSS1\.([A-Za-z0-9_-]*)\./g)) {
    const bytes = decodeB64u(m[1]);
    if (!bytes) return { ok: false, error: 'BadEncoding' };
    value.push(bytes);
  }
  return { ok: true, value };
}

export function smsLink(number: string | undefined, text: string): string {
  return `sms:${number ?? ''}?&body=${encodeURIComponent(text)}`;
}

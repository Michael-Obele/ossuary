import {
  CIRCLE_KEY_BYTES,
  CIRCLE_TAG_BYTES,
  ENVELOPE_OVERHEAD_BYTES,
  FLAG_DEFLATE,
  GCM_TAG_BYTES,
  HEADER_BYTES,
  KIND_REQUEST,
  KIND_RESPONSE,
  MAGIC,
  NONCE_BYTES,
  VERSION
} from './wire';

/** The part of a circle the envelope needs. `createCircle` (task 6.1) builds the full one. */
export interface Circle {
  /** 8 random bytes. The first 4 are the circle tag in every envelope. */
  id: Uint8Array;
  /** 32 bytes, AES-256-GCM. */
  key: Uint8Array;
  name: string;
  /** deviceId of the device that made the circle. */
  creator: string;
}

export type Kind = typeof KIND_REQUEST | typeof KIND_RESPONSE;
export type EnvelopeErrorCode =
  'BadMagic' | 'UnsupportedVersion' | 'UnknownKind' | 'WrongCircle' | 'Tampered';

export class EnvelopeError extends Error {
  constructor(
    readonly code: EnvelopeErrorCode,
    message: string
  ) {
    super(message);
    this.name = code;
  }
}
export class BadMagic extends EnvelopeError {
  constructor() {
    super('BadMagic', 'Not an Ossuary packet.');
  }
}
export class UnsupportedVersion extends EnvelopeError {
  constructor() {
    super('UnsupportedVersion', 'This packet comes from a newer version.');
  }
}
export class UnknownKind extends EnvelopeError {
  constructor() {
    super('UnknownKind', 'Unknown packet kind.');
  }
}
export class WrongCircle extends EnvelopeError {
  constructor() {
    super('WrongCircle', 'This packet belongs to another circle.');
  }
}
export class Tampered extends EnvelopeError {
  constructor() {
    super('Tampered', 'The packet is damaged or was changed.');
  }
}

export type OpenResult =
  { ok: true; kind: Kind; body: Uint8Array } | { ok: false; error: EnvelopeError };

/** A body this large after inflating is refused, so a small packet cannot fill memory. */
export const MAX_BODY_BYTES = 4 * 1024 * 1024;

const keys = new WeakMap<Uint8Array, Promise<CryptoKey>>();

function importKey(circle: Circle): Promise<CryptoKey> {
  let key = keys.get(circle.key);
  if (!key) {
    if (circle.key.length !== CIRCLE_KEY_BYTES)
      throw new RangeError('Circle key must be 32 bytes.');
    key = crypto.subtle.importKey('raw', circle.key as BufferSource, 'AES-GCM', false, [
      'encrypt',
      'decrypt'
    ]);
    keys.set(circle.key, key);
  }
  return key;
}

async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Null when the data is not valid deflate or inflates past the cap. */
async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  try {
    const stream = new Blob([data as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const parts: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    const out = new Uint8Array(total);
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  } catch {
    return null;
  }
}

/** Body as it goes in the envelope: deflated only when that is smaller (section 5). */
async function pack(body: Uint8Array): Promise<{ bytes: Uint8Array; deflated: boolean }> {
  const small = await deflate(body);
  return small.length < body.length
    ? { bytes: small, deflated: true }
    : { bytes: body, deflated: false };
}

/** Size of the sealed envelope for this body, without encrypting. */
export async function sealedSize(body: Uint8Array): Promise<number> {
  return ENVELOPE_OVERHEAD_BYTES + (await pack(body)).bytes.length;
}

/** Seals a body. Throws only when the caller passes a bad circle key. */
export async function seal(circle: Circle, kind: Kind, body: Uint8Array): Promise<Uint8Array> {
  const key = await importKey(circle);
  const { bytes, deflated } = await pack(body);
  const out = new Uint8Array(HEADER_BYTES + NONCE_BYTES + bytes.length + GCM_TAG_BYTES);
  out[0] = MAGIC;
  out[1] = VERSION;
  out[2] = kind;
  out[3] = deflated ? FLAG_DEFLATE : 0;
  out.set(circle.id.subarray(0, CIRCLE_TAG_BYTES), 4);
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  out.set(nonce, HEADER_BYTES);
  const header = out.slice(0, HEADER_BYTES);
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce as BufferSource, additionalData: header as BufferSource },
    key,
    bytes as BufferSource
  );
  out.set(new Uint8Array(sealed), HEADER_BYTES + NONCE_BYTES);
  return out;
}

/** Fails closed with a typed error and no data. Never throws on any input. */
export async function open(circle: Circle, bytes: unknown): Promise<OpenResult> {
  const fail = (error: EnvelopeError): OpenResult => ({ ok: false, error });
  try {
    if (!(bytes instanceof Uint8Array) || bytes.length < ENVELOPE_OVERHEAD_BYTES) {
      return fail(new Tampered());
    }
    if (bytes[0] !== MAGIC) return fail(new BadMagic());
    if (bytes[1] !== VERSION) return fail(new UnsupportedVersion());
    const kind = bytes[2];
    if (kind !== KIND_REQUEST && kind !== KIND_RESPONSE) return fail(new UnknownKind());
    for (let i = 0; i < CIRCLE_TAG_BYTES; i++) {
      if (bytes[4 + i] !== circle.id[i]) return fail(new WrongCircle());
    }
    const key = await importKey(circle);
    const plain = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: bytes.slice(HEADER_BYTES, HEADER_BYTES + NONCE_BYTES) as BufferSource,
          additionalData: bytes.slice(0, HEADER_BYTES) as BufferSource
        },
        key,
        bytes.slice(HEADER_BYTES + NONCE_BYTES)
      )
    );
    if ((bytes[3] & FLAG_DEFLATE) === 0) return { ok: true, kind, body: plain };
    const body = await inflate(plain);
    return body ? { ok: true, kind, body } : fail(new Tampered());
  } catch {
    // Failed tag check, or a circle with a bad key.
    return fail(new Tampered());
  }
}

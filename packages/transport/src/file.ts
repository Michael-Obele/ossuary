const MAGIC = [0x4f, 0x53, 0x53, 0x46]; // "OSSF"
const VERSION = 1;
const HEADER = MAGIC.length + 1;

export type FileError = 'Truncated' | 'BadMagic' | 'UnsupportedVersion';
export type FileResult = { ok: true; value: Uint8Array[] } | { ok: false; error: FileError };

export function packFile(envelopes: readonly Uint8Array[]): Uint8Array {
  let size = HEADER;
  for (const e of envelopes) size += 4 + e.length;
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  out.set(MAGIC, 0);
  out[MAGIC.length] = VERSION;
  let at = HEADER;
  for (const e of envelopes) {
    view.setUint32(at, e.length);
    out.set(e, at + 4);
    at += 4 + e.length;
  }
  return out;
}

/** Never throws. All or nothing: any bad byte gives an error and no list. */
export function unpackFile(bytes: unknown): FileResult {
  if (!(bytes instanceof Uint8Array)) return { ok: false, error: 'BadMagic' };
  if (bytes.length < HEADER) {
    // Short input that already disagrees with the magic is foreign, not cut.
    const same = MAGIC.slice(0, bytes.length).every((m, i) => bytes[i] === m);
    return { ok: false, error: same ? 'Truncated' : 'BadMagic' };
  }
  if (!MAGIC.every((m, i) => bytes[i] === m)) return { ok: false, error: 'BadMagic' };
  if (bytes[MAGIC.length] !== VERSION) return { ok: false, error: 'UnsupportedVersion' };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const value: Uint8Array[] = [];
  let at = HEADER;
  while (at < bytes.length) {
    if (at + 4 > bytes.length) return { ok: false, error: 'Truncated' };
    const len = view.getUint32(at);
    at += 4;
    if (len > bytes.length - at) return { ok: false, error: 'Truncated' };
    value.push(bytes.slice(at, at + len));
    at += len;
  }
  return { ok: true, value };
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** `ossuary-<slug>-<kind>-<yyyymmdd-hhmm>.ossuary`. Time is UTC so the name does not depend on the zone. */
export function fileName(circleName: string, kind: 'request' | 'response', when: Date): string {
  const slug =
    circleName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'circle';
  const d = when;
  const stamp = `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
  return `ossuary-${slug}-${kind}-${stamp}.ossuary`;
}

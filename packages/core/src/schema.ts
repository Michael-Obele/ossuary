import * as v from 'valibot';
import { DELETE_FIELD } from './wire';

const encoder = new TextEncoder();

/** Valibot action: a string of at most `n` UTF-8 bytes (not characters). */
export const maxBytes = (n: number) =>
  v.check((s: string) => encoder.encode(s).length <= n, `Must be at most ${n} bytes`);

export interface CollectionDef {
  fields: Record<string, v.GenericSchema>;
  /** Field names a complete record must have. */
  required?: readonly string[];
  /** Fields are written once; later writes are only `voided` and `$del`. */
  immutable?: boolean;
}

export interface Collection {
  readonly fields: Readonly<Record<string, v.GenericSchema>>;
  readonly required: readonly string[];
  readonly immutable: boolean;
}

export type Collections = Readonly<Record<string, Collection>>;

export type FieldCheck = { ok: true } | { ok: false; message: string };

/** Builds the schema table. Throws on a bad definition: that is a programmer error, not input. */
export function defineCollections(defs: Record<string, CollectionDef>): Collections {
  const out: Record<string, Collection> = {};
  for (const [name, def] of Object.entries(defs)) {
    const required = def.required ?? [];
    for (const f of required) {
      if (!(f in def.fields)) throw new Error(`${name}: required field "${f}" has no schema`);
    }
    out[name] = {
      fields: { ...def.fields },
      required: [...required],
      immutable: def.immutable ?? false
    };
  }
  return Object.freeze(out);
}

/** Unknown collections and unknown fields pass; a known field with a bad value fails. `$del` must be boolean. */
export function checkField(cols: Collections, c: string, f: string, value: unknown): FieldCheck {
  if (f === DELETE_FIELD) {
    return typeof value === 'boolean'
      ? { ok: true }
      : { ok: false, message: '$del must be a boolean' };
  }
  const schema = Object.hasOwn(cols, c) ? cols[c].fields[f] : undefined;
  if (!schema) return { ok: true };
  const res = v.safeParse(schema, value);
  return res.success ? { ok: true } : { ok: false, message: res.issues[0].message };
}

/** True for fields that stay writable on an immutable collection. */
export const isLateField = (f: string): boolean => f === 'voided' || f === DELETE_FIELD;

// Every sentence a person reads after a sync, in one place so the copy can be reviewed together.
// Rule from docs/ux.md: say what happened, what is safe, what to do. No jargon.
import type { FileError } from '@ossuary/transport';
import type { ApplyReport, EnvelopeError } from '@ossuary/core';
import type { PacketError } from './ossuary.svelte';
import { lastSeenLabel } from './pair-view';

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

// --- Failures ----------------------------------------------------------

export const FAILURE = {
  WrongCircle:
    'This code is from a different circle. Nothing was changed. Check you are syncing with a device in your own circle.',
  UnsupportedVersion:
    'This code comes from a newer version of the app. Nothing was changed. Update the app on both devices and try again.',
  Damaged:
    'This code is damaged or is not from Ossuary. Nothing was changed. Try again from the start.',
  WrongStep:
    'This is the wrong kind of code for this step. Nothing was changed. Check that one device asks and the other answers.',
  Other: 'The sync did not work. Nothing was changed. Try again from the start.'
} as const;

export function failureText(e: PacketError): string {
  const code: string = (e as EnvelopeError).code ?? e.name;
  switch (code) {
    case 'WrongCircle':
      return FAILURE.WrongCircle;
    case 'UnsupportedVersion':
      return FAILURE.UnsupportedVersion;
    case 'Tampered':
    case 'BadMagic':
    case 'UnknownKind':
      return FAILURE.Damaged;
    case 'UnexpectedPacket':
      return FAILURE.WrongStep;
    default:
      return FAILURE.Other;
  }
}

// --- Problems with files and pasted text -------------------------------

export const FILE_PROBLEM: Record<FileError, string> = {
  Truncated: 'looks cut short. Copy it again.',
  BadMagic: 'is not an Ossuary file.',
  UnsupportedVersion: 'comes from a newer version of the app. Update the app and try again.'
};

export const fileProblem = (name: string, e: FileError): string => `"${name}" ${FILE_PROBLEM[e]}`;

export const EMPTY_FILE = 'That file has nothing in it.';
export const DAMAGED_TEXT = 'Some of that text is damaged. Copy it again.';
// The last dot ends each part. Copies that drop it fail, so the text says to keep it.
export const NO_PARTS =
  'No parts found. Paste the whole message, from "OSS1." to the last dot. Use Copy to get it all.';

// --- Results -----------------------------------------------------------

export const NOTHING_NEW = 'Nothing new. Both devices already had these changes.';
export const FINISHED_SENDING = 'Finished. The other device now has your changes.';
const UNKNOWN_DEVICE = 'another device';

/** Collections that start with "_" hold app bookkeeping, not the user's records. */
export function collectionLabel(name: string): string {
  return name.startsWith('_') ? 'device details' : name;
}

/** "Ama's phone", "Ama's phone and Kemi's phone", "A, B and C". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? UNKNOWN_DEVICE;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Turns device ids into names. An id nobody knows becomes "another device". */
export function driftNames(
  ids: readonly string[],
  nameOf: (id: string) => string | undefined
): string[] {
  const names = ids.map((id) => nameOf(id) || UNKNOWN_DEVICE);
  return [...new Set(names)];
}

export interface SummaryText {
  /** The one-line answer. */
  headline: string;
  /** Changes added, one line per collection. */
  perCollection: string[];
  /** Anything left out, each with what to do. */
  problems: string[];
}

export function summarize(
  r: ApplyReport,
  nameOf: (id: string) => string | undefined = () => undefined
): SummaryText {
  const drift = r.rejected['clock-drift'];
  const schema = r.rejected.schema;
  const malformed = r.rejected.malformed;

  let headline: string;
  if (r.applied === 0 && r.duplicate > 0 && drift + schema + malformed === 0) {
    headline = NOTHING_NEW;
  } else if (r.applied === 0) {
    headline = 'No changes were added.';
  } else {
    headline = `Added ${count(r.applied, 'change', 'changes')}.`;
  }
  if (r.applied > 0 && r.duplicate > 0) {
    headline += ` ${r.duplicate} ${r.duplicate === 1 ? 'was' : 'were'} already here.`;
  }

  const perCollection = Object.entries(r.byCollection)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, n]) => `${collectionLabel(name)}: ${n} added`);

  const problems: string[] = [];
  if (drift > 0) {
    const who = joinNames(driftNames(r.driftDevices, nameOf));
    problems.push(
      `${count(drift, 'change was', 'changes were')} left out because the date or time on ${who} is far off. ` +
        `Set the right date and time on ${who}, then sync again. Your own records are safe.`
    );
  }
  if (schema > 0) {
    problems.push(
      `${count(schema, 'change was', 'changes were')} left out because this version of the app does not understand ${schema === 1 ? 'it' : 'them'}. Update the app on both devices.`
    );
  }
  if (malformed > 0) {
    problems.push(
      `${count(malformed, 'change was', 'changes were')} damaged and left out. Get the records again.`
    );
  }
  return { headline, perCollection, problems };
}

/** One paragraph for places that cannot show the list form. */
export function resultText(r: ApplyReport, nameOf?: (id: string) => string | undefined): string {
  const s = summarize(r, nameOf);
  return [s.headline, ...s.problems].join(' ');
}

// --- Status badge and demo banner --------------------------------------

export const DEMO_ONLY = 'Demo data only';

export const devicesLabel = (n: number): string => count(n, 'device', 'devices');

/** "Last synced 5 minutes ago" or "Never synced". */
export function syncedLabel(at: number | null, now: number): string {
  if (at === null) return 'Never synced';
  const ago = lastSeenLabel(at, now);
  return ago === 'Just now' ? 'Last synced just now' : `Last synced ${ago}`;
}

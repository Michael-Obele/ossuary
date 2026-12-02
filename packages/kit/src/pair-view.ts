import {
  JOIN_CHANNEL_WARNINGS,
  PAIRING_NAME_MAX_BYTES,
  parseJoinCode,
  readJoinInput,
  type Circle,
  type JoinCodeError,
  type LinkError
} from '@ossuary/core';
import type { JoinError, CreateError } from './ossuary.svelte';

/**
 * What to say beside each way of handing over a join code (docs/ux-brief.md 5.3, from core).
 * A code is a full key, so each way names who else could read it.
 */
export const SHARE_WARNINGS = {
  qr: [JOIN_CHANNEL_WARNINGS.inPerson],
  link: [JOIN_CHANNEL_WARNINGS.privateChat, JOIN_CHANNEL_WARNINGS.sameChannel],
  messages: [JOIN_CHANNEL_WARNINGS.sms],
  code: [JOIN_CHANNEL_WARNINGS.aloudOrPaper, JOIN_CHANNEL_WARNINGS.sameChannel]
} as const;

/** Shown only in the Android app, where the code is plain text and a phone camera cannot open it. */
export const NATIVE_CODE_NOTE =
  'This code works only inside the app. Scan it with Join a circle on the other device.';

/** True only when the typed text is exactly the circle name. */
export function leaveAllowed(typed: string, circleName: string): boolean {
  return circleName.length > 0 && typed === circleName;
}

const LINK_TEXT: Record<LinkError['code'], string> = {
  BadLink: 'That is not a join link. Scan the code again, or paste the whole link.',
  UnsupportedVersion:
    'This link comes from a newer version of the app. Update the app and try again.'
};

/** Plain sentence for any create or join failure. */
export function pairErrorText(e: JoinError | CreateError): string {
  if (e.name === 'AlreadyInCircle') return 'This device is already in a circle. Leave it first.';
  if (e.name === 'BadName') return 'Use a shorter name. Up to 24 letters.';
  const code = (e as LinkError).code;
  return LINK_TEXT[code] ?? 'That did not work. Try again.';
}

/** "Just now", "5 minutes ago", "Never" ... for a device's latest op. */
export function lastSeenLabel(wall: number | undefined, now: number): string {
  if (wall === undefined) return 'No changes seen yet';
  const s = Math.max(0, Math.round((now - wall) / 1000));
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} ${m === 1 ? 'minute' : 'minutes'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  const d = Math.floor(h / 24);
  return `${d} ${d === 1 ? 'day' : 'days'} ago`;
}

// --- Names -------------------------------------------------------------

/** What a person sees for a name that is typed: how much room is left, in letters. */
export interface NameCount {
  left: number;
  over: number;
  text: string;
}

/** The limit is in UTF-8 bytes (docs/protocol.md), the screen speaks in letters. */
export function nameCount(name: string): NameCount {
  const used = new TextEncoder().encode(name.trim()).length;
  const left = PAIRING_NAME_MAX_BYTES - used;
  if (left >= 0)
    return { left, over: 0, text: `${left} of ${PAIRING_NAME_MAX_BYTES} letters left` };
  const over = -left;
  return { left, over, text: `${over} ${over === 1 ? 'letter' : 'letters'} too many` };
}

/** Why Start this circle is off, or an empty string when it is on. */
export function startBlockReason(circleName: string, deviceName: string): string {
  const fields: [string, string][] = [
    ['circle', circleName],
    ['device', deviceName]
  ];
  for (const [what, value] of fields) {
    if (value.trim() === '') return `Type a name for the ${what} to start.`;
    const { over } = nameCount(value);
    if (over > 0)
      return `Shorten the ${what} name by ${over} ${over === 1 ? 'letter' : 'letters'} to start.`;
  }
  return '';
}

/** "Android phone" in the app, else "Chrome on Linux" and the like. Never longer than the limit. */
export function defaultDeviceName(
  ua: string = globalThis.navigator?.userAgent ?? '',
  native = false
): string {
  if (native) return 'Android phone';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'iPhone'
      : /CrOS/i.test(ua)
        ? 'ChromeOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Mac OS X|Macintosh/i.test(ua)
            ? 'Mac'
            : /Linux|X11/i.test(ua)
              ? 'Linux'
              : '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /Firefox\/|FxiOS/.test(ua)
        ? 'Firefox'
        : /Chrome\/|CriOS/.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : '';
  if (browser && os) return `${browser} on ${os}`;
  return os ? `${os} device` : 'This device';
}

// --- Joining -----------------------------------------------------------

export type JoinDoor = 'scan' | 'paste' | 'type';

export const JOIN_DOORS: Record<JoinDoor, string> = {
  scan: 'Scan the code',
  paste: 'Paste a link or code',
  type: 'Type a code'
};

/** One line under each door, so the person can tell which one fits. */
export const JOIN_DOOR_HINTS: Record<JoinDoor, string> = {
  scan: 'Best when you are side by side.',
  paste: 'Best when someone sent you a link or a code.',
  type: 'Best on a phone call or from paper.'
};

/** The door most likely to work comes first. The others stay one tap away. */
export function joinDoorOrder(hasCamera: boolean): JoinDoor[] {
  return hasCamera ? ['scan', 'paste', 'type'] : ['paste', 'type', 'scan'];
}

/** True when this device lists a camera. A camera is listed before anyone gives permission. */
export async function hasCamera(
  media: Pick<MediaDevices, 'enumerateDevices'> | undefined = globalThis.navigator?.mediaDevices
): Promise<boolean> {
  try {
    const list = (await media?.enumerateDevices()) ?? [];
    return list.some((d) => d.kind === 'videoinput');
  } catch {
    return false;
  }
}

/** A typed code, or a join text, that could not be read: one plain sentence and the line it is on. */
export interface JoinReadError {
  text: string;
  /** 1-based line of the code, when the problem is on one line. */
  line?: number;
}

export function joinReadError(e: LinkError | JoinCodeError): JoinReadError {
  const line = 'line' in e ? e.line : undefined;
  const at = line ?? 1;
  switch (e.code) {
    case 'BadLink':
      return { text: LINK_TEXT.BadLink };
    case 'UnsupportedVersion':
      // Only a typed code can have a bad first character, so only it gets the line 1 hint.
      return {
        text:
          'line' in e
            ? 'Line 1 must start with the number 1. If it does, this code comes from a newer version of the app.'
            : LINK_TEXT.UnsupportedVersion
      };
    case 'BadCheck':
      return { text: `Line ${at} does not match. Check it again.`, line };
    case 'BadCharacter':
      return {
        text: `Line ${at} has a letter or number that a code never uses. Check it again.`,
        line
      };
    case 'WrongLength':
      return { text: `Line ${at} is too short or too long. Check it again.`, line };
    case 'BadPadding':
      return { text: `The last line is not right. Check it again.`, line };
    case 'BadSize':
      return {
        text: 'A line is missing, or there is one line too many. Check how many lines you typed.'
      };
    case 'BadContent':
      return { text: 'This code does not hold a valid circle name. Check every line.' };
    default:
      return {
        text: 'This is not a join link or a join code. Paste the whole link, or the lines of the code.'
      };
  }
}

export type JoinTextResult = { ok: true; circle: Circle } | { ok: false; error: JoinReadError };

/** For the paste box: a full link, a bare `v1.` text, a typed code, or a message holding one. */
export function readJoinText(text: string): JoinTextResult {
  const r = readJoinInput(text);
  return r.ok ? { ok: true, circle: r.circle } : { ok: false, error: joinReadError(r.error) };
}

/** For the Type door: one row per line. Empty rows are ignored. */
export function readTypedLines(rows: readonly string[]): JoinTextResult {
  const r = parseJoinCode(rows.filter((l) => l.trim() !== '').join('\n'));
  return r.ok ? { ok: true, circle: r.circle } : { ok: false, error: joinReadError(r.error) };
}

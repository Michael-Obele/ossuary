import type { LinkError } from '@ossuary/core';
import type { JoinError, CreateError } from './ossuary.svelte';

/** From docs/protocol.md section 7. Shown on the create and join screens. */
export const FACE_TO_FACE =
  'Pair in person. Anyone who photographs this code can join your circle.';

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

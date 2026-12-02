// Try it alone. Demo mode is not a circle. It is a second, throwaway store on this device that
// holds made-up records, so nothing in it can ever reach the real store or another device.
// The real store stays empty, with no circle, until the person starts or joins one. That keeps
// the rule in docs/protocol.md 7 whole: a device that has a circle refuses to join another.
import type { Ossuary } from './ossuary.svelte';

/** The name of the hidden one-device circle that lets the app screens run in demo mode. */
export const DEMO_CIRCLE_NAME = 'Demo';
/** What a person types to confirm leaving demo mode. */
export const DEMO_CONFIRM_WORD = 'demo';

export type FlagStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The flag is per app, so Visits and Tally never see each other's mode. */
export const demoFlagKey = (app: string): string => `ossuary-${app}.mode`;

/** The demo store sits beside the real one under its own name. */
export const demoDbName = (base: string): string => `${base}-demo`;

export function isDemoMode(storage: FlagStorage | undefined, app: string): boolean {
  try {
    return storage?.getItem(demoFlagKey(app)) === 'demo';
  } catch {
    return false;
  }
}

/** False when the browser blocks storage. Then the demo cannot start, and the caller says so. */
export function setDemoMode(storage: FlagStorage | undefined, app: string, on: boolean): boolean {
  try {
    if (!storage) return false;
    if (on) storage.setItem(demoFlagKey(app), 'demo');
    else storage.removeItem(demoFlagKey(app));
    return true;
  } catch {
    return false;
  }
}

/** True when the typed word is the confirm word. Case and outer spaces do not matter. */
export function demoLeaveAllowed(typed: string): boolean {
  return typed.trim().toLowerCase() === DEMO_CONFIRM_WORD;
}

/**
 * Empties the demo store and turns the mode off. Only the demo store is touched: the real store
 * lives under another name, and nothing here opens it.
 */
export async function leaveDemo(
  ossuary: Pick<Ossuary, 'leave'>,
  storage: FlagStorage | undefined,
  app: string,
  typed: string
): Promise<boolean> {
  if (!demoLeaveAllowed(typed)) return false;
  const emptied = await ossuary.leave(DEMO_CIRCLE_NAME);
  if (!emptied) return false;
  return setDemoMode(storage, app, false);
}

// --- Words --------------------------------------------------------------

export type LeaveIntent = 'start' | 'join';

export const LEAVE_DEMO = {
  title: 'You are trying the app alone',
  body: 'Nothing here is real, and nothing leaves this device. To start or join a circle, the demo data goes first.',
  start: 'Start a circle',
  join: 'Join a circle',
  warn: (n: number): string =>
    n === 0
      ? 'This removes the demo data. Nothing else is on this device.'
      : `This removes everything on this device: the demo data and anything you added while trying the app. ${n} ${n === 1 ? 'record' : 'records'} in all.`,
  type: `To go on, type ${DEMO_CONFIRM_WORD}.`,
  go: (intent: LeaveIntent): string =>
    intent === 'start' ? 'Remove the demo and start a circle' : 'Remove the demo and join a circle',
  cancel: 'Keep the demo',
  failed: 'Could not remove the demo data. Nothing was changed. Try again.'
} as const;

export const WELCOME = {
  lines: [
    'Your records stay on this device.',
    'Devices in a circle share them as sealed messages.',
    'No account, no server.'
  ],
  start: 'Start a circle',
  join: 'Join a circle',
  startHint: 'For the first device.',
  joinHint: 'For a device that is not the first.',
  alone: 'Try it alone first',
  aloneHint: 'Fills the app with made up records. Nothing leaves this device.',
  aloneFailed: 'This browser blocks storage, so the demo cannot start. Nothing was changed.'
} as const;

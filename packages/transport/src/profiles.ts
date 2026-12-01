import {
  BUDGET_FILE,
  BUDGET_QR,
  BUDGET_QR_LARGE,
  BUDGET_QR_SMALL,
  BUDGET_SMS,
  FPS_QR,
  FPS_QR_LARGE,
  FPS_QR_SMALL
} from '@ossuary/core';

export type ProfileName = 'qr' | 'qr-small' | 'qr-large' | 'sms' | 'file';
export type Ecc = 'L' | 'M';

export interface Profile {
  name: ProfileName;
  maxSealedBytes: number;
  /** QR error correction. Absent for sms and file. */
  ecc?: Ecc;
  /** Default frames per second. Absent for sms and file. */
  fps?: number;
}

// Every number comes from wire.ts; only the ECC letters are chosen here (protocol section 6).
export const PROFILES: Readonly<Record<ProfileName, Profile>> = Object.freeze({
  qr: { name: 'qr', maxSealedBytes: BUDGET_QR, ecc: 'M', fps: FPS_QR },
  'qr-small': { name: 'qr-small', maxSealedBytes: BUDGET_QR_SMALL, ecc: 'M', fps: FPS_QR_SMALL },
  'qr-large': { name: 'qr-large', maxSealedBytes: BUDGET_QR_LARGE, ecc: 'L', fps: FPS_QR_LARGE },
  sms: { name: 'sms', maxSealedBytes: BUDGET_SMS },
  file: { name: 'file', maxSealedBytes: BUDGET_FILE }
});

/** Returns undefined for an unknown name. */
export function profileFor(name: string): Profile | undefined {
  return Object.hasOwn(PROFILES, name) ? PROFILES[name as ProfileName] : undefined;
}

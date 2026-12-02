// The kit knows nothing about Capacitor. The native shell injects `window.Capacitor`, and the app
// hands over a saver for files, so the kit stays free of native plugins.

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
}

/** True inside the Capacitor Android app. False in every browser and in tests. */
export function isNative(): boolean {
  try {
    const cap = (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;
    return cap?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

export type NativeSaver = (file: File) => Promise<void>;

let saver: NativeSaver | undefined;

/** The app registers how a file leaves the phone (share sheet or a real folder). */
export function setNativeSaver(fn: NativeSaver | undefined): void {
  saver = fn;
}

export function getNativeSaver(): NativeSaver | undefined {
  return saver;
}

/** The pairing link as the native app shows it: only the `v1.<payload>` part after `#`. */
export function bareFragment(link: string): string {
  const i = link.indexOf('#');
  return i < 0 ? link : link.slice(i + 1);
}

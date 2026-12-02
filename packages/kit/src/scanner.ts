// Camera wrapper. Everything the browser provides comes in through `ScanEnv`, so the
// fallback and error logic can be tested in Bun without a camera.

export type ScanError =
  'denied' | 'no-camera' | 'insecure-context' | 'unsupported' | 'camera-failed';
export type Facing = 'environment' | 'user';
export type ScanStatus = 'idle' | 'starting' | 'scanning' | 'stopped' | 'error';

export interface DetectedCode {
  rawValue: string;
}
export interface Detector {
  detect(source: ImageBitmapSource): Promise<DetectedCode[]>;
}
export type DetectorFactory = new (opts: { formats: string[] }) => Detector;

export interface ScanEnv {
  isSecureContext: boolean;
  mediaDevices?: Pick<MediaDevices, 'getUserMedia'>;
  /** The native BarcodeDetector, when the browser has one. */
  BarcodeDetector?: DetectorFactory;
  /** Loads the ponyfill. Dynamic import keeps the wasm out of the main bundle. */
  loadPonyfill: () => Promise<DetectorFactory>;
}

export function browserEnv(): ScanEnv {
  const g = globalThis as unknown as {
    isSecureContext?: boolean;
    navigator?: { mediaDevices?: MediaDevices };
    BarcodeDetector?: DetectorFactory;
  };
  return {
    isSecureContext: g.isSecureContext === true,
    mediaDevices: g.navigator?.mediaDevices,
    BarcodeDetector: g.BarcodeDetector,
    loadPonyfill: async () =>
      (await import('barcode-detector/ponyfill')).BarcodeDetector as unknown as DetectorFactory
  };
}

/** Why the camera cannot be used at all, or null when it may be tried. */
export function cameraBlocker(env: ScanEnv): ScanError | null {
  if (!env.isSecureContext) return 'insecure-context';
  if (!env.mediaDevices || typeof env.mediaDevices.getUserMedia !== 'function') return 'no-camera';
  return null;
}

/** Maps a getUserMedia rejection to a typed error. Never throws. */
export function classifyCameraError(e: unknown): ScanError {
  const name = typeof e === 'object' && e !== null ? (e as { name?: unknown }).name : undefined;
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
    case 'DevicesNotFoundError':
      return 'no-camera';
    default:
      return 'camera-failed';
  }
}

const OPTIONS_BELOW = 'use one of the options below.';

/** What a person reads when the camera cannot be used. The app has no browser, so it says app settings. */
export function scanReason(error: ScanError, native = false): string {
  switch (error) {
    case 'denied':
      return `The camera is blocked. Allow it in the ${native ? 'app' : 'browser'} settings, or ${OPTIONS_BELOW}`;
    case 'no-camera':
      return `No camera was found. Use one of the options below.`;
    case 'insecure-context':
      return `The camera only works on a secure page. Use one of the options below.`;
    case 'unsupported':
      return `This ${native ? 'app' : 'browser'} cannot read codes from the camera. Use one of the options below.`;
    case 'camera-failed':
      return `The camera did not start. Try again, or ${OPTIONS_BELOW}`;
  }
}

/** The paste box and file picker show whenever the camera is not in use or not working. */
export function fallbacksVisible(status: ScanStatus): boolean {
  return status !== 'scanning' && status !== 'starting';
}

export async function pickDetector(env: ScanEnv): Promise<Detector> {
  const Ctor = env.BarcodeDetector ?? (await env.loadPonyfill());
  return new Ctor({ formats: ['qr_code'] });
}

/** Drops a read equal to the one before it. A different read in between resets it. */
export class Dedupe {
  #last: string | null = null;
  accept(text: string): boolean {
    if (text === this.#last) return false;
    this.#last = text;
    return true;
  }
  reset(): void {
    this.#last = null;
  }
}

/** Reads QR codes out of an image file. Returns [] when none is found or the file is not an image. */
export async function scanImageFile(file: Blob, env: ScanEnv = browserEnv()): Promise<string[]> {
  try {
    const detector = await pickDetector(env);
    const bitmap = await createImageBitmap(file);
    try {
      return (await detector.detect(bitmap)).map((c) => c.rawValue);
    } finally {
      bitmap.close();
    }
  } catch {
    return [];
  }
}

export interface ScannerOptions {
  env?: ScanEnv;
  facing?: Facing;
  /** Milliseconds between detection passes. */
  intervalMs?: number;
  onRead: (text: string) => void;
  onStatus?: (status: ScanStatus, error: ScanError | null) => void;
}

export class Scanner {
  #opts: ScannerOptions;
  #env: ScanEnv;
  #stream: MediaStream | null = null;
  #timer: ReturnType<typeof setTimeout> | null = null;
  #dedupe = new Dedupe();
  // Bumped on every start and stop so a late camera answer cannot revive a stopped scanner.
  #run = 0;
  status: ScanStatus = 'idle';
  error: ScanError | null = null;
  facing: Facing;

  constructor(opts: ScannerOptions) {
    this.#opts = opts;
    this.#env = opts.env ?? browserEnv();
    this.facing = opts.facing ?? 'environment';
  }

  #set(status: ScanStatus, error: ScanError | null = null): void {
    this.status = status;
    this.error = error;
    this.#opts.onStatus?.(status, error);
  }

  /** Never throws. Failures land in `status` and `error`. */
  async start(video: HTMLVideoElement): Promise<void> {
    this.#release();
    const run = ++this.#run;
    this.#dedupe.reset();
    const blocked = cameraBlocker(this.#env);
    if (blocked) return this.#set('error', blocked);
    this.#set('starting');
    let stream: MediaStream;
    let detector: Detector;
    try {
      stream = await this.#env.mediaDevices!.getUserMedia({
        video: { facingMode: { ideal: this.facing } },
        audio: false
      });
    } catch (e) {
      if (run === this.#run) this.#set('error', classifyCameraError(e));
      return;
    }
    if (run !== this.#run) {
      for (const t of stream.getTracks()) t.stop();
      return;
    }
    try {
      detector = await pickDetector(this.#env);
      video.srcObject = stream;
      await video.play();
    } catch {
      for (const t of stream.getTracks()) t.stop();
      if (run === this.#run) this.#set('error', 'unsupported');
      return;
    }
    if (run !== this.#run) {
      for (const t of stream.getTracks()) t.stop();
      return;
    }
    this.#stream = stream;
    this.#set('scanning');
    const tick = async () => {
      if (run !== this.#run) return;
      try {
        if (video.readyState >= 2) {
          for (const code of await detector.detect(video)) {
            if (run === this.#run && this.#dedupe.accept(code.rawValue)) {
              this.#opts.onRead(code.rawValue);
            }
          }
        }
      } catch {
        // One bad frame is not an error. The next pass tries again.
      }
      if (run === this.#run)
        this.#timer = setTimeout(() => void tick(), this.#opts.intervalMs ?? 120);
    };
    this.#timer = setTimeout(() => void tick(), 0);
  }

  /** Switches camera and restarts. */
  async toggleFacing(video: HTMLVideoElement): Promise<void> {
    this.facing = this.facing === 'environment' ? 'user' : 'environment';
    await this.start(video);
  }

  #release(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    if (this.#stream) for (const t of this.#stream.getTracks()) t.stop();
    this.#stream = null;
  }

  /** Stops the camera. Safe to call twice. */
  stop(): void {
    this.#run++;
    this.#release();
    if (this.status !== 'idle' && this.status !== 'error') this.#set('stopped');
  }
}

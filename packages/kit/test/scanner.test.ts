/* eslint-disable @typescript-eslint/require-await, @typescript-eslint/no-unnecessary-type-assertion -- fakes mimic async browser APIs */
import { describe, expect, test } from 'bun:test';
import {
  Dedupe,
  Scanner,
  cameraBlocker,
  classifyCameraError,
  fallbacksVisible,
  pickDetector,
  scanReason,
  type DetectorFactory,
  type ScanEnv,
  type ScanStatus
} from '../src/scanner';

const fakeDetector = (tag: string): DetectorFactory =>
  class {
    static tag = tag;
    async detect() {
      return [];
    }
  } as unknown as DetectorFactory;

function env(over: Partial<ScanEnv> = {}): ScanEnv {
  return {
    isSecureContext: true,
    mediaDevices: { getUserMedia: async () => ({}) as MediaStream },
    loadPonyfill: async () => fakeDetector('ponyfill'),
    ...over
  };
}

describe('cameraBlocker', () => {
  test('insecure page', () => {
    expect(cameraBlocker(env({ isSecureContext: false }))).toBe('insecure-context');
  });
  test('no media devices', () => {
    expect(cameraBlocker(env({ mediaDevices: undefined }))).toBe('no-camera');
  });
  test('usable', () => {
    expect(cameraBlocker(env())).toBeNull();
  });
});

describe('classifyCameraError', () => {
  test.each([
    ['NotAllowedError', 'denied'],
    ['SecurityError', 'denied'],
    ['NotFoundError', 'no-camera'],
    ['OverconstrainedError', 'no-camera'],
    ['AbortError', 'camera-failed']
  ])('%s', (name, want) => {
    expect(classifyCameraError({ name })).toBe(want as never);
  });
  test('never throws on odd input', () => {
    for (const x of [null, undefined, 42, 'x', {}])
      expect(classifyCameraError(x)).toBe('camera-failed');
  });
});

describe('fallbacks', () => {
  test('visible whenever the camera is not in use', () => {
    const shown: Record<ScanStatus, boolean> = {
      idle: true,
      starting: false,
      scanning: false,
      stopped: true,
      error: true
    };
    for (const [s, want] of Object.entries(shown)) {
      expect(fallbacksVisible(s as ScanStatus)).toBe(want);
    }
  });

  test.each([
    ['insecure page', { isSecureContext: false }, 'insecure-context'],
    ['no camera', { mediaDevices: undefined }, 'no-camera'],
    [
      'permission denied',
      {
        mediaDevices: {
          getUserMedia: async () => {
            throw Object.assign(new Error('x'), { name: 'NotAllowedError' });
          }
        }
      },
      'denied'
    ]
  ])('%s leaves the scanner in error with fallbacks shown', async (_n, over, code) => {
    const seen: ScanStatus[] = [];
    const s = new Scanner({ env: env(over), onRead: () => {}, onStatus: (st) => seen.push(st) });
    await s.start({} as HTMLVideoElement);
    expect(s.status).toBe('error');
    expect(s.error).toBe(code as never);
    expect(fallbacksVisible(s.status)).toBe(true);
  });
});

describe('detector selection', () => {
  test('uses the native detector when present', async () => {
    const d = await pickDetector(env({ BarcodeDetector: fakeDetector('native') }));
    expect((d.constructor as unknown as { tag: string }).tag).toBe('native');
  });
  test('loads the ponyfill only when native is missing', async () => {
    let loads = 0;
    const e = env({
      loadPonyfill: async () => {
        loads++;
        return fakeDetector('ponyfill');
      }
    });
    const d = await pickDetector(e);
    expect((d.constructor as unknown as { tag: string }).tag).toBe('ponyfill');
    expect(loads).toBe(1);
    await pickDetector(
      env({ BarcodeDetector: fakeDetector('native'), loadPonyfill: e.loadPonyfill })
    );
    expect(loads).toBe(1);
  });
});

describe('Dedupe', () => {
  test('drops identical consecutive reads only', () => {
    const d = new Dedupe();
    expect([d.accept('a'), d.accept('a'), d.accept('b'), d.accept('a')]).toEqual([
      true,
      false,
      true,
      true
    ]);
  });
});

describe('Scanner run with a fake camera', () => {
  function fakeStream() {
    const track = {
      stopped: 0,
      stop() {
        this.stopped++;
      }
    };
    return { track, stream: { getTracks: () => [track] } as unknown as MediaStream };
  }
  const video = () =>
    ({ readyState: 4, play: async () => {}, srcObject: null }) as unknown as HTMLVideoElement;

  test('reads, ignores repeats, and stops the camera', async () => {
    const { track, stream } = fakeStream();
    const reads = ['A', 'A', 'B'];
    let n = 0;
    const Det = class {
      async detect() {
        return n < reads.length ? [{ rawValue: reads[n++] }] : [];
      }
    } as unknown as DetectorFactory;
    const got: string[] = [];
    const s = new Scanner({
      env: env({ mediaDevices: { getUserMedia: async () => stream }, BarcodeDetector: Det }),
      intervalMs: 1,
      onRead: (t) => got.push(t)
    });
    await s.start(video());
    expect(s.status).toBe('scanning');
    await Bun.sleep(50);
    s.stop();
    s.stop();
    expect(got).toEqual(['A', 'B']);
    expect(track.stopped).toBe(1);
    expect(s.status).toBe('stopped');
  });

  test('a stop during startup still releases the camera', async () => {
    const { track, stream } = fakeStream();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const s = new Scanner({
      env: env({
        mediaDevices: { getUserMedia: async () => (await gate, stream) },
        BarcodeDetector: fakeDetector('n')
      }),
      onRead: () => {}
    });
    const started = s.start(video());
    s.stop();
    release();
    await started;
    expect(track.stopped).toBe(1);
    expect(s.status).not.toBe('scanning');
  });
});

describe('scanReason', () => {
  const all = ['denied', 'no-camera', 'insecure-context', 'unsupported', 'camera-failed'] as const;
  test('web wording is unchanged', () => {
    expect(scanReason('denied')).toBe(
      'The camera is blocked. Allow it in the browser settings, or use one of the options below.'
    );
    expect(scanReason('unsupported')).toBe(
      'This browser cannot read codes from the camera. Use one of the options below.'
    );
  });
  test('the app says app settings and never browser', () => {
    expect(scanReason('denied', true)).toBe(
      'The camera is blocked. Allow it in the app settings, or use one of the options below.'
    );
    for (const e of all) expect(scanReason(e, true)).not.toMatch(/browser/i);
  });
});

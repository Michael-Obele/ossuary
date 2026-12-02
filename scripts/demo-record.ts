// Drives both devices through one demo run and records both screens.
//
// Why CDP on two sockets instead of screen taps: the app is a web view on both sides, so the
// same selector based actions work on the phone and the laptop. Tap coordinates would break on
// every layout change and on a different phone.
//
// What it cannot do: it cannot point a camera. The phone scan is the one human step, and the
// script stops and waits for a keypress there.
//
// Usage:
//   bun scripts/demo-record.ts                     full run, records both screens
//   bun scripts/demo-record.ts --dry               no recording, prints each step
//   bun scripts/demo-record.ts --phone=apk         drive the installed APK instead of Chrome
//   bun scripts/demo-record.ts --no-join           skip the camera step
//   bun scripts/demo-record.ts --encode-only      rebuild the mp4s from a previous run

import { mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const ROOT = `${import.meta.dir}/..`;
const OUT = `${ROOT}/.demo`;
const LAPTOP_PORT = 9333;
const PHONE_PORT = 9444;
const LAPTOP_URL = process.env.DEMO_URL ?? 'https://oss-visits.netlify.app/';
const APK_PACKAGE = 'app.ossuary.visits';

// scrcpy records at native resolution with no time limit, and one instance per device. It needs
// adb on PATH for the child process, so both paths are resolved once.
const ADB_BIN = Bun.which('adb') ?? '/home/node/android/platform-tools/adb';
const SCRCPY_BIN = Bun.which('scrcpy') ?? `${process.env.HOME}/.local/bin/scrcpy`;

/** Serial of the first attached phone, needed so a second device can be added later. */
let phoneSerial = '';

const args = new Set(process.argv.slice(2));
const dry = args.has('--dry');
const encodeOnly = args.has('--encode-only');
const skipJoin = args.has('--no-join');
const keepState = args.has('--keep-state');
const phoneMode = process.argv.find((a) => a.startsWith('--phone='))?.split('=')[1] ?? 'chrome';

// ---------------------------------------------------------------- terminal

const say = (msg: string) => console.log(`\n\u001b[36m${msg}\u001b[0m`);
const ok = (msg: string) => console.log(`  \u001b[32mok\u001b[0m ${msg}`);
const warn = (msg: string) => console.log(`  \u001b[33mwarn\u001b[0m ${msg}`);

async function shell(cmd: string[]): Promise<{ code: number; out: string }> {
  const p = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(p.stdout).text(),
    new Response(p.stderr).text(),
    p.exited
  ]);
  return { code, out: `${out}${err}` };
}

/** Blocks until the person presses Enter. The only manual step in the run. */
async function pressEnter(prompt: string): Promise<void> {
  process.stdout.write(`\n\u001b[33m>> ${prompt} then press Enter\u001b[0m `);
  for await (const _ of console) {
    return;
  }
}

// ---------------------------------------------------------------- CDP client

type Target = { type: string; url: string; webSocketDebuggerUrl: string };

/** The subset of CDP messages this script reads. Everything else is ignored. */
type CdpMessage = {
  id?: number;
  method?: string;
  params?: { data?: string; sessionId?: number; metadata?: { timestamp?: number } };
  result?: unknown;
  error?: unknown;
};

/** Shape of a Runtime.evaluate reply. */
type EvalReply = { result?: { value?: unknown }; exceptionDetails?: { text?: string } };

/** A stale adb forward accepts the request and never answers, so every call needs a deadline. */
async function getJson<T>(url: string, ms = 4000): Promise<T> {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  return (await r.json()) as T;
}

class Cdp {
  #ws: WebSocket;
  #seq = 0;
  #pending = new Map<number, { res: (v: unknown) => void; rej: (e: unknown) => void }>();
  #frames: { data: string; ts: number }[] = [];
  recording = false;

  private constructor(ws: WebSocket) {
    this.#ws = ws;
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data)) as CdpMessage;
      if (m.method === 'Page.screencastFrame') {
        if (this.recording) {
          this.#frames.push({
            data: m.params?.data ?? '',
            ts: m.params?.metadata?.timestamp ?? Date.now()
          });
        }
        void this.send('Page.screencastFrameAck', { sessionId: m.params?.sessionId }).catch(
          () => {}
        );
        return;
      }
      if (m.id && this.#pending.has(m.id)) {
        const p = this.#pending.get(m.id)!;
        this.#pending.delete(m.id);
        if (m.error) p.rej(new Error(JSON.stringify(m.error)));
        else p.res(m.result);
      }
    };
  }

  static async attach(port: number): Promise<Cdp> {
    const list = await getJson<Target[]>(`http://127.0.0.1:${port}/json/list`);
    const page = list.find((t) => t.type === 'page' && !t.url.startsWith('devtools://'));
    if (!page) throw new Error(`no page target on port ${port}`);
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    const cdp = new Cdp(ws);
    await new Promise<void>((res, rej) => {
      ws.onopen = () => res();
      ws.onerror = () => rej(new Error(`cannot open ${page.webSocketDebuggerUrl}`));
    });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    return cdp;
  }

  send(method: string, params: Record<string, unknown> = {}, timeoutMs = 15000): Promise<unknown> {
    return new Promise((res, rej) => {
      const id = ++this.#seq;
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        rej(new Error(`CDP ${method} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.#pending.set(id, {
        res: (v) => {
          clearTimeout(timer);
          res(v);
        },
        rej: (err) => {
          clearTimeout(timer);
          rej(err instanceof Error ? err : new Error(String(err)));
        }
      });
      this.#ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate<T = unknown>(expression: string): Promise<T | undefined> {
    const r = (await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    })) as EvalReply;
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text ?? 'evaluate failed');
    return r.result?.value as T | undefined;
  }

  /** Clicks the first button or link whose text contains `text`. Returns false when absent. */
  async clickText(text: string): Promise<boolean> {
    return (
      (await this.evaluate<boolean>(`(() => {
        const t = ${JSON.stringify(text)}.toLowerCase();
        const el = [...document.querySelectorAll('button, a, label, [role="button"], [role="radio"], summary')]
          .find((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().toLowerCase().includes(t));
        if (!el) return false;
        el.click();
        return true;
      })()`)) === true
    );
  }

  /** Fills the first field whose placeholder, label, name or aria-label contains `hint`. */
  async fill(hint: string, value: string): Promise<boolean> {
    return (
      (await this.evaluate<boolean>(`(() => {
        const h = ${JSON.stringify(hint)}.toLowerCase();
        const fields = [...document.querySelectorAll('input, textarea')];
        const match = fields.find((f) => {
          const label = (f.closest('label') || {}).innerText || '';
          return [f.placeholder, f.name, f.id, f.getAttribute('aria-label'), label]
            .filter(Boolean).some((s) => String(s).toLowerCase().includes(h));
        }) || fields[0];
        if (!match) return false;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
          ?? Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
        setter?.call(match, ${JSON.stringify(value)});
        match.dispatchEvent(new Event('input', { bubbles: true }));
        match.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`)) === true
    );
  }

  hasText(text: string): Promise<boolean> {
    return this.evaluate<boolean>(
      `document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`
    ).then((v) => v === true);
  }

  /**
   * Fills the nth field on the page. The app labels inputs with sibling text rather than
   * placeholder or for= attributes, so position is the only reliable handle.
   */
  async fillNth(index: number, value: string): Promise<boolean> {
    return (
      (await this.evaluate<boolean>(`(() => {
        const f = document.querySelectorAll('input:not([type=checkbox]):not([type=radio]), textarea')[${index}];
        if (!f) return false;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
          ?? Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
        setter?.call(f, ${JSON.stringify(value)});
        f.dispatchEvent(new Event('input', { bubbles: true }));
        f.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`)) === true
    );
  }

  async waitForText(text: string, timeoutMs = 15000): Promise<boolean> {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      if (await this.hasText(text)) return true;
      await Bun.sleep(250);
    }
    return false;
  }

  async go(url: string): Promise<void> {
    await this.send('Page.navigate', { url });
    await Bun.sleep(800);
  }

  async startRecording(): Promise<void> {
    this.#frames = [];
    this.recording = true;
    await this.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 82,
      maxWidth: 1280,
      maxHeight: 900,
      everyNthFrame: 1
    });
  }

  /** Saves one screenshot, used to eyeball a screen the script cannot verify itself. */
  async screenshot(path: string): Promise<void> {
    const r = (await this.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    await writeFile(path, Buffer.from(r.data, 'base64'));
  }

  async stopRecording(label: string): Promise<number> {
    this.recording = false;
    await this.send('Page.stopScreencast');
    const dir = `${OUT}/frames-${label}`;
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    let n = 0;
    for (const f of this.#frames) {
      n += 1;
      await writeFile(`${dir}/${String(n).padStart(6, '0')}.jpg`, Buffer.from(f.data, 'base64'));
    }
    return n;
  }

  close(): void {
    this.#ws.close();
  }
}

/** Auto-accepts the camera prompt so the person never has to click Allow. */
async function grantCapture(port: number, origin: string): Promise<void> {
  try {
    const v = await getJson<{ webSocketDebuggerUrl: string }>(
      `http://127.0.0.1:${port}/json/version`
    );
    const ws = new WebSocket(v.webSocketDebuggerUrl);
    await new Promise<void>((res, rej) => {
      ws.onopen = () => res();
      ws.onerror = () => rej(new Error('browser socket refused'));
    });
    ws.send(
      JSON.stringify({
        id: 1,
        method: 'Browser.grantPermissions',
        params: { origin, permissions: ['videoCapture'] }
      })
    );
    await Bun.sleep(400);
    ws.close();
  } catch {
    warn(`could not pre-grant camera on port ${port}, expect one Allow tap`);
  }
}

// ---------------------------------------------------------------- encoding

/** Rebuilds an mp4 from a folder of jpeg frames, honouring real frame timing. */
async function encodeFrames(label: string, fps: number): Promise<string> {
  const dir = `${OUT}/frames-${label}`;
  const files = [...new Bun.Glob('*.jpg').scanSync({ cwd: dir })].sort();
  if (files.length === 0) throw new Error(`no frames in ${dir}`);
  const list = files.map((f) => `file '${dir}/${f}'`).join('\n');
  await writeFile(`${OUT}/${label}.txt`, `${list}\n`);
  const out = `${OUT}/${label}.mp4`;
  const r = await shell([
    'ffmpeg',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    `${OUT}/${label}.txt`,
    '-vsync',
    'vfr',
    '-r',
    String(fps),
    '-c:v',
    'libx264',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-an',
    out
  ]);
  if (r.code !== 0) throw new Error(`ffmpeg failed for ${label}: ${r.out.slice(-400)}`);
  return out;
}

// ---------------------------------------------------------------- main

async function preflight(): Promise<void> {
  say('Preflight');
  const dev = await shell(['adb', 'devices']);
  if (!/device\s*$/m.test(dev.out)) throw new Error('no authorised adb device');
  phoneSerial =
    dev.out
      .split('\n')
      .find((l) => /\sdevice\s*$/.test(l))
      ?.split(/\s+/)[0] ?? '';
  ok(`phone attached${phoneSerial ? ` (${phoneSerial})` : ''}`);

  if (!existsSync('/usr/bin/ffmpeg')) throw new Error('ffmpeg missing');
  ok('ffmpeg present');

  if (!existsSync(SCRCPY_BIN)) {
    throw new Error(
      `scrcpy missing at ${SCRCPY_BIN}. See scripts/demo-record.md for the two line install`
    );
  }
  ok(`scrcpy at ${SCRCPY_BIN}`);

  for (const [name, port] of [
    ['laptop', LAPTOP_PORT],
    ['phone', PHONE_PORT]
  ] as const) {
    try {
      await getJson(`http://127.0.0.1:${port}/json/version`);
      ok(`${name} CDP on ${port}`);
    } catch {
      throw new Error(
        `${name} CDP not answering on ${port}. Start it with the commands in scripts/demo-record.md`
      );
    }
  }
}

/**
 * A sleeping phone freezes its tab, and every CDP call to it then hangs. Wake it and keep the
 * screen on for the length of the run.
 */
async function wakePhone(): Promise<void> {
  await shell(['adb', 'shell', 'input', 'keyevent', 'KEYCODE_WAKEUP']);
  await shell(['adb', 'shell', 'wm', 'dismiss-keyguard']);
  await shell(['adb', 'shell', 'svc', 'power', 'stayon', 'true']);
  await Bun.sleep(600);
  ok('phone awake and held on');
}

async function resetLaptop(): Promise<void> {
  say('Reset laptop state');
  const origin = new URL(LAPTOP_URL).origin;
  const cdp = await Cdp.attach(LAPTOP_PORT);
  await cdp.send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' });
  await cdp.go(LAPTOP_URL);
  await cdp.go(LAPTOP_URL);
  cdp.close();
  ok(`${origin} cleared`);
}

async function resetPhone(): Promise<void> {
  say('Reset phone state');
  if (phoneMode === 'apk') {
    await shell(['adb', 'shell', 'pm', 'clear', APK_PACKAGE]);
    ok(`${APK_PACKAGE} data cleared`);
    return;
  }
  const origin = new URL(LAPTOP_URL).origin;
  const cdp = await Cdp.attach(PHONE_PORT);
  await cdp.send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' });
  await cdp.go(`${origin}/`);
  cdp.close();
  ok(`${origin} cleared on phone`);
}

async function run(): Promise<void> {
  await mkdir(OUT, { recursive: true });
  await preflight();
  await wakePhone();

  if (encodeOnly) {
    say('Encode only');
    console.log(`  ${await encodeFrames('laptop', 15)}`);
    console.log(`  ${await encodeFrames('phone', 15)}`);
    return;
  }

  if (!keepState) {
    await resetLaptop();
    await resetPhone();
  }

  const grantOrigin = new URL(LAPTOP_URL).origin;
  await grantCapture(LAPTOP_PORT, grantOrigin);
  await grantCapture(PHONE_PORT, grantOrigin);

  const laptop = await Cdp.attach(LAPTOP_PORT);
  const phone = await Cdp.attach(PHONE_PORT);
  let phoneRec: Bun.Subprocess | null = null;

  if (!dry) {
    await laptop.startRecording();
    phoneRec = Bun.spawn(
      [SCRCPY_BIN, '-s', phoneSerial, '--no-window', `--record=${OUT}/phone.mkv`],
      { env: { ...process.env, ADB: ADB_BIN }, stdout: 'ignore', stderr: 'ignore' }
    );
    await Bun.sleep(1500);
    ok('both recordings started');
  }

  try {
    // 1. Laptop starts a circle, then opens the screen that carries the pairing QR.
    say(`${dry ? '[dry] ' : ''}Laptop: start a circle`);
    await laptop.go(LAPTOP_URL);
    if (!(await laptop.clickText('Start a circle'))) throw new Error('no "Start a circle" button');
    if (!(await laptop.waitForText('Name of the circle', 6000)))
      throw new Error('create form did not open');
    await laptop.fillNth(0, 'Demo circle');
    await laptop.fillNth(1, 'Laptop');
    if (!(await laptop.clickText('Start this circle')))
      throw new Error('no "Start this circle" button');
    const inCircle = await laptop.waitForText('1 device', 10000);
    ok(inCircle ? 'circle created' : 'circle state not seen, check the laptop screen');

    // The QR lives on /circle behind one button, not on the page you land on after creating.
    const origin = new URL(LAPTOP_URL).origin;
    await laptop.go(`${origin}/circle`);
    if (!(await laptop.clickText('Add another device'))) warn('no "Add another device" button');
    await Bun.sleep(1200);
    await laptop.screenshot(`${OUT}/qr-check.png`);
    ok(`pairing screen captured to ${OUT}/qr-check.png, open it to confirm the QR is drawn`);

    // 2. Phone joins by scanning. The only human step.
    if (!skipJoin) {
      say(`${dry ? '[dry] ' : ''}Phone: open the scanner`);
      if (phoneMode === 'apk') {
        await shell([
          'adb',
          'shell',
          'monkey',
          '-p',
          APK_PACKAGE,
          '-c',
          'android.intent.category.LAUNCHER',
          '1'
        ]);
        await Bun.sleep(2500);
      } else {
        await phone.go(`${new URL(LAPTOP_URL).origin}/join`);
      }
      if (!(await phone.clickText('join'))) warn('no join control on the phone, navigate manually');
      if (!dry) {
        await pressEnter(
          'Point the phone camera at the laptop QR. Keep both screens flat and still'
        );
      }
      const joined = await laptop.waitForText('2 device', 25000);
      ok(joined ? 'phone joined, laptop shows 2 devices' : 'join not detected, check the laptop');
    }

    // 3. Phone writes a record. Fields are Name, Sex, Age years, Age months, Village, Phone.
    //    Skipped when the join was skipped, because a device outside a circle has no patient form.
    if (await phone.hasText('No circle yet')) {
      warn('phone is not in a circle, so the record steps are skipped');
      say('Done');
      return;
    }
    say(`${dry ? '[dry] ' : ''}Phone: add a patient`);
    await phone.go(`${origin}/patients/new`);
    await phone.fillNth(0, 'Ada Nwosu');
    await phone.fillNth(1, '30');
    await phone.fillNth(3, 'Demo village');
    await phone.clickText('Female');
    if (!(await phone.clickText('Save patient'))) warn('no "Save patient" button');
    const saved = await phone.waitForText('ada', 8000);
    ok(saved ? 'patient saved on the phone' : 'patient name not visible, check the form');

    // 4. Two-camera exchange. The phone reads the laptop request, the laptop webcam reads the
    //    phone response. Neither can be driven by script, so this step waits for the person.
    say(`${dry ? '[dry] ' : ''}Laptop: sync`);
    await laptop.go(`${origin}/sync`);
    if (!dry) {
      await pressEnter(
        'Point the phone at the laptop request QR, then the laptop camera at the phone'
      );
    }
    const synced = await laptop.waitForText('ada', 25000);
    ok(synced ? 'laptop received the record' : 'record not received yet, check both sync screens');

    say('Done');
  } finally {
    await shell(['adb', 'shell', 'svc', 'power', 'stayon', 'false']);
    if (!dry) {
      phoneRec?.kill('SIGINT');
      await Bun.sleep(1500);
      ok(existsSync(`${OUT}/phone.mkv`) ? 'phone clip saved' : 'phone clip missing, check scrcpy');
      const frames = await laptop.stopRecording('laptop');
      ok(`${frames} laptop frames captured`);
      laptop.close();
      phone.close();
      console.log(`\nNext: bun scripts/demo-record.ts --encode-only`);
    } else {
      laptop.close();
      phone.close();
    }
  }
}

await run();

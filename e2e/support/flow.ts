import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

// The circle and sync steps that three specs share. When the screens change, they change here.
// The checks on console errors, other origins and cookies stay in each spec, in plain sight.

// Set E2E_VISITS_PORT or E2E_TALLY_PORT when the usual port is held by a dev server.
export const VISITS = `http://localhost:${process.env.E2E_VISITS_PORT ?? '5181'}`;
export const TALLY = `http://localhost:${process.env.E2E_TALLY_PORT ?? '5182'}`;

export interface Device {
  name: string;
  context: BrowserContext;
  page: Page;
  errors: string[];
  foreign: string[];
}

/** A fresh browser context standing in for one phone. It records errors and outside requests. */
export async function device(browser: Browser, base: string, name: string): Promise<Device> {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors: string[] = [];
  const foreign: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url}`);
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  // Any request to another origin means the app reached outside the device.
  context.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.origin !== base)
      foreign.push(r.url());
  });
  return { name, context, page, errors, foreign };
}

/** Starts a circle on this page and returns the join link shown for it. */
export async function startCircle(
  page: Page,
  base: string,
  circleName: string,
  deviceName: string
): Promise<string> {
  await page.goto(`${base}/circle`);
  await page.getByRole('button', { name: 'Start a circle' }).click();
  await page.locator('#circle-name').fill(circleName);
  await page.locator('#device-name').fill(deviceName);
  await page.getByRole('button', { name: 'Start this circle' }).click();
  await expect(page.getByText('Your circle is ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Add another device' }).click();
  await page.locator('summary', { hasText: 'Send a link' }).click();
  const link = page.locator('#pair-link');
  await expect(link).toHaveValue(/\/join#/);
  return link.inputValue();
}

/** Opens a join link on this page and joins with the given device name. */
export async function joinByLink(page: Page, base: string, link: string, deviceName: string) {
  await page.goto(link);
  await page.locator('#join-device').fill(deviceName);
  await page.getByRole('button', { name: 'Join this circle' }).click();
  // A new device lands on the guided first sync, not on an empty list.
  await expect(page).toHaveURL(`${base}/sync?joined=1`);
  await expect(page.getByRole('heading', { name: 'Joined, 1 of 3' })).toBeVisible();
}

// The sync screen starts from /sync. A full load resets the screen state.
async function syncFresh(page: Page, base: string) {
  await page.goto(`${base}/sync`);
  await expect(page.locator('#sync-title')).toBeVisible();
}

// Text tab: each part is one <p class="font-mono"> inside the "Send as text" list.
async function sentText(page: Page): Promise<string> {
  const rows = page.locator('section[aria-label="Send as text"] li p.font-mono');
  await expect(rows.first()).toBeAttached();
  const parts = await rows.allTextContents();
  expect(parts.length).toBeGreaterThan(0);
  return parts.join('\n');
}

async function pasteText(page: Page, text: string) {
  await page.locator('#exchange-paste').fill(text);
  await page.getByRole('button', { name: 'Use this text' }).click();
}

/** The device that wants records asks. Returns the request text to carry to the other device. */
export async function requestRecords(page: Page, base: string): Promise<string> {
  await syncFresh(page, base);
  await page.getByRole('button', { name: 'Get records from another device' }).click();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  return sentText(page);
}

/** The device that holds the records answers a request. Returns the answer text. */
export async function sendRecords(page: Page, base: string, request: string): Promise<string> {
  await syncFresh(page, base);
  await page.getByRole('button', { name: 'Send my records to another device' }).click();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await pasteText(page, request);
  return sentText(page);
}

/** One whole direction: `getter` asks, `sender` answers, `getter` takes the answer in. */
export async function getRecords(getter: Page, sender: Page, base: string) {
  const request = await requestRecords(getter, base);
  const answer = await sendRecords(sender, base, request);
  await getter.getByRole('button', { name: 'Text', exact: true }).click();
  await getter.getByRole('button', { name: 'Bring in the answer' }).click();
  await pasteText(getter, answer);
  await expect(
    getter.getByRole('heading', { level: 2, name: /^(This direction is done|Both devices match)$/ })
  ).toBeVisible();
}

/** Makes this page report no camera. Headless Chromium lists a placeholder camera otherwise. */
export async function withoutCamera(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        enumerateDevices: () => Promise.resolve([{ kind: 'audioinput', deviceId: '', label: '' }])
      },
      configurable: true
    });
  });
}

/** Makes this page report a camera that refuses. `window.__cameraAsks` counts the requests. */
export async function withCamera(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __cameraAsks: number }).__cameraAsks = 0;
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        enumerateDevices: () =>
          Promise.resolve([{ kind: 'videoinput', deviceId: 'cam', label: '' }]),
        getUserMedia: () => {
          (window as unknown as { __cameraAsks: number }).__cameraAsks++;
          return Promise.reject(new DOMException('refused', 'NotAllowedError'));
        }
      },
      configurable: true
    });
  });
}

/** Opens the "Read it out" door on the creator and returns the lines of the typed code. */
export async function readCodeLines(page: Page): Promise<string[]> {
  await page.locator('summary', { hasText: 'Read it out' }).click();
  const text = await page.locator('details[open] pre').innerText();
  return text.split('\n').filter((l) => l.trim() !== '');
}

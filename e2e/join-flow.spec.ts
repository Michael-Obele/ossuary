import { expect, test, type Page } from '@playwright/test';
import {
  TALLY,
  VISITS,
  device,
  readCodeLines,
  startCircle,
  withCamera,
  withoutCamera
} from './support/flow';

// The join screens, with and without a camera, and the three ways to carry a code. Each phone is
// its own browser context. Nothing but the typed or pasted text passes between them.
const APPS = [
  { name: 'Visits', base: VISITS, circle: 'Team visits' },
  { name: 'Tally', base: TALLY, circle: 'My market' }
];

async function openJoin(page: Page, base: string) {
  await page.goto(`${base}/circle`);
  await page.getByRole('button', { name: 'Join a circle' }).click();
  await expect(
    page.getByRole('heading', { name: 'Get the code from the other device' })
  ).toBeVisible();
}

async function expectJoined(page: Page, base: string, circle: string) {
  await expect(page.getByText(`You are joining ${circle}`)).toBeVisible();
  await page.locator('#join-device').fill('Device B');
  await page.getByRole('button', { name: 'Join this circle' }).click();
  await expect(page).toHaveURL(`${base}/sync?joined=1`);
  await expect(page.getByRole('heading', { name: 'Joined, 1 of 3' })).toBeVisible();
  await expect(page.getByText('Get records from the device you joined from.')).toBeVisible();
}

for (const app of APPS) {
  test(`${app.name}: the start form opens filled, counts letters and blocks a long name`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    try {
      await a.page.goto(`${app.base}/circle`);
      await expect(a.page.locator('#circle-name')).toHaveValue(app.circle);
      await expect(a.page.locator('#device-name')).not.toHaveValue('');
      const start = a.page.getByRole('button', { name: 'Start this circle' });
      await expect(start).toBeEnabled();
      await expect(a.page.locator('#circle-name-count')).toHaveText(
        `${24 - new TextEncoder().encode(app.circle).length} of 24 letters left`
      );

      // 12 two byte letters fill the limit exactly, one more is too many.
      await a.page.locator('#circle-name').fill('\u00e9'.repeat(13));
      await expect(a.page.locator('#circle-name-count')).toHaveText('2 letters too many');
      await expect(start).toBeDisabled();
      await expect(a.page.locator('#start-reason')).toHaveText(
        'Shorten the circle name by 2 letters to start.'
      );
      await a.page.locator('#circle-name').fill('\u00e9'.repeat(12));
      await expect(start).toBeEnabled();
      expect(a.errors).toEqual([]);
    } finally {
      await a.context.close();
    }
  });
}

test('Visits: a typed code joins, and one wrong character names its line', async ({ browser }) => {
  const a = await device(browser, VISITS, 'A');
  const b = await device(browser, VISITS, 'B');
  try {
    await startCircle(a.page, VISITS, 'Demo circle', 'Device A');
    const lines = await readCodeLines(a.page);
    expect(lines.length).toBeGreaterThanOrEqual(5);
    expect(lines.length).toBeLessThanOrEqual(7);
    // The warnings for this door are on the screen.
    await expect(a.page.getByText('Read it quietly. Tear up the paper after.')).toBeVisible();

    // No camera: the box that takes a paste comes first, ready for typing, with no camera error.
    await withoutCamera(b.page);
    await openJoin(b.page, VISITS);
    await expect(b.page.locator('#join-paste')).toBeFocused();
    await expect(b.page.getByText(/camera is blocked|No camera was found/)).toHaveCount(0);
    await expect(b.page.locator('summary').first()).toContainText('Paste a link or code');

    await b.page.locator('summary', { hasText: 'Type a code' }).click();
    const bad = lines.map((l, i) =>
      i === 1 ? l.replace(/^./, (c) => (c === '2' ? '3' : '2')) : l
    );
    for (let i = 0; i < bad.length; i++) {
      if (i > 0) await b.page.getByRole('button', { name: 'Add a line' }).click();
      await b.page.locator(`#type-line-${i}`).fill(bad[i]);
    }
    await b.page.getByRole('button', { name: 'Check the code' }).click();
    await expect(b.page.getByRole('alert')).toHaveText('Line 2 does not match. Check it again.');
    await expect(b.page.locator('#type-line-1')).toHaveAttribute('aria-invalid', 'true');
    // Nothing was joined.
    await expect(b.page).toHaveURL(`${VISITS}/circle`);
    await expect(b.page.getByText('You are joining')).toHaveCount(0);

    await b.page.locator('#type-line-1').fill(lines[1]);
    await b.page.getByRole('button', { name: 'Check the code' }).click();
    await expectJoined(b.page, VISITS, 'Demo circle');

    for (const d of [a, b]) {
      expect(d.errors, `console errors on device ${d.name}`).toEqual([]);
      expect(d.foreign, `requests to other origins on device ${d.name}`).toEqual([]);
      expect(await d.context.cookies(), `cookies on device ${d.name}`).toEqual([]);
    }
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test('Visits: a pasted link or bare text joins, and the camera waits for a tap', async ({
  browser
}) => {
  const a = await device(browser, VISITS, 'A');
  const b = await device(browser, VISITS, 'B');
  const c = await device(browser, VISITS, 'C');
  try {
    const link = await startCircle(a.page, VISITS, 'Demo circle', 'Device A');

    // With a camera: scanning is the first door, the camera has not been asked, and a line says why.
    await withCamera(b.page);
    await openJoin(b.page, VISITS);
    await expect(b.page.locator('summary').first()).toContainText('Scan the code');
    await expect(b.page.getByText('It does not record or send anything.')).toBeVisible();
    expect(
      await b.page.evaluate(() => (window as never as { __cameraAsks: number }).__cameraAsks)
    ).toBe(0);
    await b.page.getByRole('button', { name: 'Turn on the camera' }).click();
    await expect
      .poll(() => b.page.evaluate(() => (window as never as { __cameraAsks: number }).__cameraAsks))
      .toBe(1);
    // A refused camera leaves the other doors one tap away.
    await b.page.locator('summary', { hasText: 'Paste a link or code' }).click();
    await b.page.locator('#join-paste').fill(`Hi, join us here: ${link} thanks!`);
    await b.page.getByRole('button', { name: 'Continue' }).click();
    await expectJoined(b.page, VISITS, 'Demo circle');

    // The bare text that the Android app shares, with no address in front.
    await withoutCamera(c.page);
    await openJoin(c.page, VISITS);
    await c.page.locator('#join-paste').fill(link.slice(link.indexOf('#') + 1));
    await c.page.getByRole('button', { name: 'Continue' }).click();
    await expectJoined(c.page, VISITS, 'Demo circle');

    for (const d of [a, b, c]) {
      expect(d.foreign, `requests to other origins on device ${d.name}`).toEqual([]);
      expect(await d.context.cookies(), `cookies on device ${d.name}`).toEqual([]);
    }
    expect(a.errors, 'console errors on device A').toEqual([]);
    expect(c.errors, 'console errors on device C').toEqual([]);
  } finally {
    await a.context.close();
    await b.context.close();
    await c.context.close();
  }
});

test('Visits: text that is not a code gets a plain sentence', async ({ browser }) => {
  const b = await device(browser, VISITS, 'B');
  try {
    await withoutCamera(b.page);
    await openJoin(b.page, VISITS);
    await b.page.locator('#join-paste').fill('hello there');
    await b.page.getByRole('button', { name: 'Continue' }).click();
    await expect(b.page.getByRole('alert')).toContainText(
      'This is not a join link or a join code.'
    );
    expect(b.errors).toEqual([]);
  } finally {
    await b.context.close();
  }
});

test('Visits: in a native build the shared code is the bare v1. text', async ({ browser }) => {
  const a = await device(browser, VISITS, 'A');
  try {
    await a.page.addInitScript(() => {
      (window as unknown as { Capacitor: object }).Capacitor = { isNativePlatform: () => true };
    });
    await a.page.goto(`${VISITS}/circle`);
    // The app names its device after the phone, not the browser.
    await expect(a.page.locator('#device-name')).toHaveValue('Android phone');
    await a.page.getByRole('button', { name: 'Start this circle' }).click();
    await a.page.getByRole('button', { name: 'Add another device' }).click();
    await a.page.locator('summary', { hasText: 'Send a link' }).click();
    await expect(a.page.locator('#pair-link')).toHaveValue(/^v1\./);
    await expect(
      a.page.locator('details[open]').getByText('This code works only inside the app.')
    ).toBeVisible();
  } finally {
    await a.context.close();
  }
});

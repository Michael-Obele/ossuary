import { expect, test } from '@playwright/test';
import { TALLY, VISITS, device, startCircle } from './support/flow';
import type { Page } from '@playwright/test';

// The banner is drawn twice (phone header and wide screen). Only the one that shows counts.
const banner = (page: Page) =>
  page.locator('p[role="note"]:visible', { hasText: 'Demo data only' });

// What a new person meets: the welcome card, the still first frame, the duplicate message on a
// wide screen, and "Try it alone first" with its way out. Each device is a fresh browser context.
const APPS = [
  { name: 'visits', title: 'Visits', base: VISITS, key: 'ossuary-visits.mode' },
  { name: 'tally', title: 'Tally', base: TALLY, key: 'ossuary-tally.mode' }
];

for (const app of APPS) {
  test(`${app.name}: the welcome card, the first frame and the one message on /sync`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    try {
      await a.page.setViewportSize({ width: 1280, height: 800 });
      await a.page.goto(`${app.base}/`);
      await expect(a.page.getByRole('heading', { level: 1, name: app.title })).toBeVisible();
      // The still first frame is gone once the app draws its own screen.
      await expect(a.page.locator('#boot')).toHaveCount(0);
      for (const line of [
        'Your records stay on this device.',
        'Devices in a circle share them as sealed messages.',
        'No account, no server.'
      ])
        await expect(a.page.getByText(line)).toBeVisible();
      await expect(a.page.getByText(/packet/i)).toHaveCount(0);
      const card = a.page.locator('[data-slot="card"]');
      expect((await card.boundingBox())!.width).toBeLessThanOrEqual(448);
      for (const name of ['Start a circle', 'Join a circle', 'Try it alone first']) {
        const box = await a.page.getByRole('button', { name }).boundingBox();
        expect(box!.height, `${name} is at least 44 px tall`).toBeGreaterThanOrEqual(44);
      }

      await a.page.getByRole('button', { name: 'Start a circle' }).click();
      await expect(a.page).toHaveURL(`${app.base}/circle`);
      await expect(a.page.locator('#circle-name')).toBeVisible();
      await a.page.goBack();
      await a.page.getByRole('button', { name: 'Join a circle' }).click();
      await expect(a.page).toHaveURL(`${app.base}/join`);

      // On a wide screen the message about having no circle appears once, not twice.
      await a.page.goto(`${app.base}/sync`);
      await expect(a.page.getByText('This device is not in a circle yet')).toHaveCount(1);

      expect(a.errors, 'console errors').toEqual([]);
      expect(a.foreign, 'requests to other origins').toEqual([]);
      expect(await a.context.cookies(), 'cookies').toEqual([]);
    } finally {
      await a.context.close();
    }
  });

  test(`${app.name}: with JavaScript blocked the page still shows the app name`, async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(`${app.base}/`);
      await expect(page.locator('#boot')).toContainText(app.title);
      // Chromium keeps <noscript> hidden when scripting is switched off from outside, so the
      // words are read from the page rather than from what is drawn.
      expect(await page.locator('noscript').textContent()).toContain('needs JavaScript');
    } finally {
      await context.close();
    }
  });

  test(`${app.name}: try it alone, then replace the demo by typing a word`, async ({ browser }) => {
    const a = await device(browser, app.base, 'A');
    const b = await device(browser, app.base, 'B');
    try {
      // Device B holds a real circle, so a real join link exists.
      const link = await startCircle(b.page, app.base, 'Real circle', 'Device B');

      await a.page.goto(`${app.base}/`);
      await a.page.getByRole('button', { name: 'Try it alone first' }).click();
      await expect(banner(a.page)).toBeVisible();
      await expect(a.page.getByRole('button', { name: 'Try it alone first' })).toHaveCount(0);
      await a.page.reload();
      await expect(banner(a.page)).toBeVisible();

      // A join link opened while trying the app alone does not join. It offers to replace the demo.
      await a.page.goto(link);
      await expect(
        a.page.getByRole('heading', { name: 'You are trying the app alone' })
      ).toBeVisible();
      await expect(a.page.getByRole('button', { name: 'Join this circle' })).toHaveCount(0);

      const go = a.page.getByRole('button', { name: 'Remove the demo and join a circle' });
      await expect(go).toBeDisabled();
      await a.page.locator('#demo-confirm').fill('dem');
      await expect(go).toBeDisabled();
      await a.page.locator('#demo-confirm').fill('Demo');
      await expect(go).toBeEnabled();
      await go.click();

      // The demo is gone, the link is kept, and the real join form opens.
      await expect(a.page.locator('#join-device')).toBeVisible();
      expect(await a.page.evaluate((k) => localStorage.getItem(k), app.key)).toBeNull();
      await a.page.locator('#join-device').fill('Device A');
      await a.page.getByRole('button', { name: 'Join this circle' }).click();
      await expect(a.page).toHaveURL(`${app.base}/sync?joined=1`);
      // The demo's own bookkeeping is gone too, so nothing says demo data is still here.
      const saved = await a.page.evaluate(
        (k) => localStorage.getItem(k),
        app.key.replace('.mode', '.demo')
      );
      expect((JSON.parse(saved ?? '{"on":false}') as { on: boolean }).on).toBe(false);

      expect(a.errors, 'console errors on A').toEqual([]);
      expect(b.errors, 'console errors on B').toEqual([]);
      expect(a.foreign, 'requests to other origins on A').toEqual([]);
      expect(await a.context.cookies(), 'cookies on A').toEqual([]);
    } finally {
      await a.context.close();
      await b.context.close();
    }
  });

  test(`${app.name}: leaving the demo to start a circle leaves a clean device`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    try {
      await a.page.goto(`${app.base}/`);
      await a.page.getByRole('button', { name: 'Try it alone first' }).click();
      await expect(banner(a.page)).toBeVisible();
      await a.page.goto(`${app.base}/circle`);
      // The Start page opens with that choice made.
      await a.page.locator('#demo-confirm').fill('demo');
      await a.page.getByRole('button', { name: 'Remove the demo and start a circle' }).click();
      await expect(a.page.locator('#circle-name')).toBeVisible();
      // Nothing of the demo is left: the welcome card is back on the first screen.
      await a.page.goto(`${app.base}/`);
      await expect(a.page.getByRole('button', { name: 'Try it alone first' })).toBeVisible();
      await expect(banner(a.page)).toHaveCount(0);
    } finally {
      await a.context.close();
    }
  });
}

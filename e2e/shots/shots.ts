import { test, type Browser, type Page } from '@playwright/test';
import { join } from 'node:path';
import { TALLY, VISITS, getRecords, joinByLink, startCircle } from '../support/flow';

// One round of pictures: both apps, 390 and 1280 px wide, light and dark.
const round = process.env.SHOT_ROUND ?? 'r1';
const out = join(import.meta.dirname, '../../.kiro/reports/screens');
const APPS = [
  { name: 'visits', base: VISITS },
  { name: 'tally', base: TALLY }
];
const SIZES = [
  { tag: '390', width: 390, height: 844 },
  { tag: '1280', width: 1280, height: 800 }
];
const SCHEMES = ['light', 'dark'] as const;

async function shot(page: Page, app: string, name: string, size: string, scheme: string) {
  // Let the card line finish drawing (600 ms) before the picture.
  await page.waitForTimeout(900);
  await page.screenshot({
    path: join(out, `first-run-${round}-${app}-${name}-${size}-${scheme}.png`),
    fullPage: true
  });
}

async function context(browser: Browser, size: (typeof SIZES)[number], scheme: string) {
  const c = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    colorScheme: scheme as 'light' | 'dark'
  });
  return { c, p: await c.newPage() };
}

for (const app of APPS) {
  for (const size of SIZES) {
    for (const scheme of SCHEMES) {
      test(`${round} ${app.name} ${size.tag} ${scheme}`, async ({ browser }) => {
        // The still first frame: scripts off, so it stays.
        const off = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          colorScheme: scheme,
          javaScriptEnabled: false
        });
        const boot = await off.newPage();
        await boot.goto(`${app.base}/`);
        await shot(boot, app.name, 'boot', size.tag, scheme);
        await off.close();

        // Welcome, and the demo.
        const a = await context(browser, size, scheme);
        await a.p.goto(`${app.base}/`);
        await shot(a.p, app.name, 'welcome', size.tag, scheme);
        await a.p.getByRole('button', { name: 'Try it alone first' }).click();
        await a.p.locator('p[role="note"]:visible').first().waitFor();
        await shot(a.p, app.name, 'demo-list', size.tag, scheme);
        await a.p.goto(`${app.base}/circle`);
        await a.p.locator('#demo-confirm').fill('de');
        await shot(a.p, app.name, 'demo-leave', size.tag, scheme);
        await a.c.close();

        // Two devices: first sync after joining, the tabs, and the card after each direction.
        const x = await context(browser, size, scheme);
        const y = await context(browser, size, scheme);
        const link = await startCircle(x.p, app.base, 'Demo circle', 'Ama phone');
        await joinByLink(y.p, app.base, link, 'Kemi phone');
        await shot(y.p, app.name, 'sync-idle', size.tag, scheme);
        await y.p.getByRole('button', { name: 'Get records from another device' }).click();
        await shot(y.p, app.name, 'sync-tabs', size.tag, scheme);
        await getRecords(y.p, x.p, app.base);
        await shot(y.p, app.name, 'card-one', size.tag, scheme);
        await x.p.getByRole('button', { name: 'I am done sending' }).click();
        await getRecords(x.p, y.p, app.base);
        await shot(x.p, app.name, 'card-two', size.tag, scheme);
        await x.c.close();
        await y.c.close();
      });
    }
  }
}

import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { TALLY, VISITS, device, getRecords, joinByLink, startCircle } from './support/flow';

// Axe on the first-run screens. Only serious and critical findings fail the test.
// The half-width viewport (195 px) is a stand-in for 200 percent zoom, not the same thing.
// It makes the layout reflow the same way, so it catches the same overflow problems.
const APPS = [
  { name: 'visits', base: VISITS },
  { name: 'tally', base: TALLY }
];
const WIDTHS = [
  { tag: '390', width: 390 },
  { tag: 'half-width', width: 195 }
];

async function serious(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const bad = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) ${v.help}`);
  expect(bad, `axe on ${label}`).toEqual([]);
}

// Focus must land on the step heading when the step changes, so a screen reader announces it.
async function expectHeadingFocus(page: Page, id: string) {
  await expect.poll(() => page.evaluate((h) => document.activeElement?.id === h, id)).toBe(true);
}

for (const app of APPS) {
  for (const w of WIDTHS) {
    test.describe(`${app.name} at ${w.tag}`, () => {
      test.use({ viewport: { width: w.width, height: 844 } });

      test('welcome, start, each join door, sync and success have no serious axe issues', async ({
        browser
      }) => {
        const a = await device(browser, app.base, 'A');
        const b = await device(browser, app.base, 'B');
        try {
          await a.page.goto(`${app.base}/`);
          await serious(a.page, 'welcome');

          // The start form is the default on /circle, so the step begins on load, not on a click.
          await a.page.goto(`${app.base}/circle`);
          await serious(a.page, 'start form');
          await expectHeadingFocus(a.page, 'start-title');

          const link = await startCircle(a.page, app.base, 'Axe circle', 'Ama phone');
          await serious(a.page, 'circle created');

          await b.page.goto(`${app.base}/join`);
          await serious(b.page, 'join doors');
          for (const door of [/paste/i, /type/i, /scan/i]) {
            await b.page.locator('summary', { hasText: door }).first().click();
            await serious(b.page, `join door ${door.source}`);
          }

          await joinByLink(b.page, app.base, link, 'Kemi phone');
          await serious(b.page, 'sync after joining');
          await expectHeadingFocus(b.page, 'sync-title');

          await getRecords(b.page, a.page, app.base);
          await serious(b.page, 'success after one direction');
          await expectHeadingFocus(b.page, 'sync-title');

          expect(a.errors, 'console errors on A').toEqual([]);
          expect(b.errors, 'console errors on B').toEqual([]);
          expect(a.foreign, 'requests to other origins on A').toEqual([]);
          expect(b.foreign, 'requests to other origins on B').toEqual([]);
          expect(await a.context.cookies(), 'cookies on A').toEqual([]);
          expect(await b.context.cookies(), 'cookies on B').toEqual([]);
        } finally {
          await a.context.close();
          await b.context.close();
        }
      });
    });
  }
}

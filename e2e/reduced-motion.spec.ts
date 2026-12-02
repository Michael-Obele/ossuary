import { expect, test, type Page } from '@playwright/test';
import { TALLY, VISITS, device, getRecords, joinByLink, startCircle } from './support/flow';

// With the reduced motion setting on, the success card must start no animation.
const APPS = [
  { name: 'visits', base: VISITS },
  { name: 'tally', base: TALLY }
];

const running = (page: Page) => page.evaluate(() => document.getAnimations().length);

for (const app of APPS) {
  test(`${app.name}: reduced motion starts no animation on the success card`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    const b = await device(browser, app.base, 'B');
    // The joining device is the one that reads the success card, so it asks for reduced motion.
    await b.context.close();
    const reduced = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await reduced.newPage();
    const errors: string[] = [];
    const foreign: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url}`);
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    reduced.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.origin !== app.base)
        foreign.push(r.url());
    });
    try {
      const link = await startCircle(a.page, app.base, 'Motion circle', 'Ama phone');
      await joinByLink(page, app.base, link, 'Kemi phone');
      await getRecords(page, a.page, app.base);
      expect(await running(page), 'animations running under reduced motion').toBe(0);
      expect(errors, 'console and page errors on the reduced device').toEqual([]);
      expect(foreign, 'requests to other origins on the reduced device').toEqual([]);
      expect(await reduced.cookies(), 'cookies on the reduced device').toEqual([]);
      expect(a.errors, 'console errors on A').toEqual([]);
      expect(a.foreign, 'requests to other origins on A').toEqual([]);
      expect(await a.context.cookies(), 'cookies on A').toEqual([]);
    } finally {
      await reduced.close();
      await a.context.close();
    }
  });
}

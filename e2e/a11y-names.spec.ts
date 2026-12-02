import { expect, test, type Page } from '@playwright/test';
import { TALLY, VISITS, device, readCodeLines, withoutCamera } from './support/flow';

// Accessibility-tree check for names. Every control a screen reader can reach must have a
// name: a label, aria-label, aria-labelledby, visible text, or a title. Axe is not installed
// in this repo, so the rule is a small DOM check that follows the same name order.
const APPS = [
  {
    name: 'visits',
    base: VISITS,
    routes: [
      '/',
      '/sync',
      '/circle',
      '/join',
      '/settings',
      '/about',
      '/lab',
      '/visits/new',
      '/patients/new'
    ]
  },
  {
    name: 'tally',
    base: TALLY,
    routes: [
      '/',
      '/sync',
      '/circle',
      '/join',
      '/settings',
      '/about',
      '/lab',
      '/customers',
      '/entries/new'
    ]
  }
];

// Runs in the page. Returns a description of each reachable control with no name.
async function unnamedControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const byId = (id: string) => document.getElementById(id);
    const textOf = (ids: string) =>
      ids
        .split(/\s+/)
        .map((id) => byId(id)?.textContent?.trim() ?? '')
        .join(' ')
        .trim();
    const labelFor = (el: HTMLElement) => {
      const labels = (el as HTMLInputElement).labels;
      return labels
        ? Array.from(labels)
            .map((l) => l.textContent?.trim() ?? '')
            .join(' ')
            .trim()
        : '';
    };
    const nameOf = (el: HTMLElement): string => {
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) return textOf(labelledby);
      const aria = el.getAttribute('aria-label')?.trim();
      if (aria) return aria;
      const label = labelFor(el);
      if (label) return label;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
        return (el.getAttribute('title') ?? '').trim();
      }
      return (el.textContent ?? el.getAttribute('title') ?? '').trim();
    };
    const isHidden = (el: HTMLElement) =>
      el.closest('[hidden], [aria-hidden="true"]') !== null ||
      getComputedStyle(el).display === 'none' ||
      getComputedStyle(el).visibility === 'hidden';
    const controls = Array.from(
      document.querySelectorAll<HTMLElement>(
        'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="link"]'
      )
    );
    const missing: string[] = [];
    for (const el of controls) {
      if (isHidden(el)) continue;
      if (!nameOf(el)) {
        const id = el.id ? `#${el.id}` : '';
        missing.push(
          `${el.tagName.toLowerCase()}${id} ${el.getAttribute('class') ?? ''}`.trim().slice(0, 120)
        );
      }
    }
    return missing;
  });
}

for (const app of APPS) {
  test(`${app.name}: every reachable control has an accessible name on each route`, async ({
    page
  }) => {
    const failures: string[] = [];
    for (const route of app.routes) {
      await page.goto(`${app.base}${route}`);
      await expect(page.locator('main').first()).toBeAttached();
      const missing = await unnamedControls(page);
      for (const m of missing) failures.push(`${route}: ${m}`);
    }
    expect(failures, 'controls with no accessible name').toEqual([]);
  });
}

// Screens that a cold load of a route never reaches: each step of starting and joining a circle.
// Every state is checked for controls with no name, and the doors for their own headings.
for (const app of APPS) {
  test(`${app.name}: start, add device, join and first sync states have names`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    const b = await device(browser, app.base, 'B');
    const failures: string[] = [];
    const check = async (page: Page, state: string) => {
      for (const m of await unnamedControls(page)) failures.push(`${state}: ${m}`);
    };
    try {
      await a.page.goto(`${app.base}/circle`);
      await expect(a.page.locator('#circle-name')).toBeVisible();
      await check(a.page, 'start form');
      await a.page.locator('#circle-name').fill('x'.repeat(30));
      await check(a.page, 'start form too long');
      await a.page.locator('#circle-name').fill('Demo circle');
      await a.page.getByRole('button', { name: 'Start this circle' }).click();
      await expect(a.page.getByText('Your circle is ready.')).toBeVisible();
      await check(a.page, 'circle started');
      await a.page.getByRole('button', { name: 'Add another device' }).click();
      await check(a.page, 'add device, code door');
      await a.page.locator('summary', { hasText: 'Send a link' }).click();
      await check(a.page, 'add device, link door');
      const link = await a.page.locator('#pair-link').inputValue();
      const lines = await readCodeLines(a.page);
      await check(a.page, 'add device, read it out door');
      await a.page.getByRole('button', { name: 'Done adding' }).click();
      await a.page.locator('summary', { hasText: 'Danger zone' }).click();
      await check(a.page, 'danger zone open');

      await withoutCamera(b.page);
      await b.page.goto(`${app.base}/circle`);
      await b.page.getByRole('button', { name: 'Join a circle' }).click();
      await expect(b.page.locator('#join-paste')).toBeVisible();
      await check(b.page, 'join, paste door');
      await b.page.locator('#join-paste').fill('hello');
      await b.page.getByRole('button', { name: 'Continue' }).click();
      await expect(b.page.getByRole('alert')).toBeVisible();
      await check(b.page, 'join, paste error');
      await b.page.locator('summary', { hasText: 'Type a code' }).click();
      await b.page.locator('#type-line-0').fill(lines[0].replace(/^./, '9'));
      await b.page.getByRole('button', { name: 'Check the code' }).click();
      await expect(b.page.getByRole('alert')).toBeVisible();
      await check(b.page, 'join, type door with an error');
      await b.page.locator('summary', { hasText: 'Scan the code' }).click();
      await check(b.page, 'join, scan door');
      await b.page.goto(link);
      await expect(b.page.locator('#join-device')).toBeVisible();
      await check(b.page, 'join, confirm');
      await b.page.locator('#join-device').fill('Device B');
      await b.page.getByRole('button', { name: 'Join this circle' }).click();
      await expect(b.page.getByRole('heading', { name: 'Joined, 1 of 3' })).toBeVisible();
      await check(b.page, 'first sync after joining');
      expect(failures, 'controls with no accessible name').toEqual([]);
    } finally {
      await a.context.close();
      await b.context.close();
    }
  });
}

// Trying the app alone: the list, Settings, Sync and the page that asks before the demo goes.
for (const app of APPS) {
  test(`${app.name}: the demo states have names`, async ({ browser }) => {
    const a = await device(browser, app.base, 'A');
    const failures: string[] = [];
    try {
      await a.page.goto(`${app.base}/`);
      await a.page.getByRole('button', { name: 'Try it alone first' }).click();
      for (const route of ['/', '/settings', '/sync', '/circle', '/join']) {
        await a.page.goto(`${app.base}${route}`);
        await expect(a.page.locator('main').first()).toBeAttached();
        for (const m of await unnamedControls(a.page)) failures.push(`demo ${route}: ${m}`);
      }
      await a.page.locator('#demo-confirm').fill('de');
      for (const m of await unnamedControls(a.page)) failures.push(`demo confirm typed: ${m}`);
      expect(failures, 'controls with no accessible name').toEqual([]);
    } finally {
      await a.context.close();
    }
  });
}

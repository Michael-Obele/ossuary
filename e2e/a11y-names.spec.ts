import { expect, test, type Page } from '@playwright/test';
import { TALLY, VISITS } from './support/flow';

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

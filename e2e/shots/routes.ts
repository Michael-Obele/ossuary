import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { TALLY, VISITS } from '../support/flow';

// Pictures of every route with demo data loaded, for a UI review round.
//   SHOT_ROUND=ui2 E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192 \
//     bunx playwright test -c e2e/shots/shots.config.ts routes
const round = process.env.SHOT_ROUND ?? 'ui-round';
const out = join(import.meta.dirname, '../../.kiro/reports/ui-rounds', round);
const APPS = [
  {
    name: 'visits',
    base: VISITS,
    listRoute: '/',
    detail: 'a[href*="/patients/"]:not([href$="/new"])',
    fixed: ['/', '/visits/new', '/patients/new', '/sync', '/circle', '/settings', '/about']
  },
  {
    name: 'tally',
    base: TALLY,
    listRoute: '/customers',
    detail: 'a[href*="/customers/"]',
    fixed: ['/', '/customers', '/entries/new', '/sync', '/circle', '/settings', '/about']
  }
];
const SIZES = [
  { tag: '390', width: 390, height: 844 },
  { tag: '1280', width: 1280, height: 800 }
];
const SCHEMES = ['light', 'dark'] as const;

async function snap(page: Page, app: string, route: string, size: string, scheme: string) {
  await page.waitForTimeout(400);
  const slug = route === '/' ? 'home' : route.replace(/^\//, '').replace(/[/]/g, '-');
  await page.screenshot({
    path: join(out, `${app}-${slug}-${size}-${scheme}.png`),
    fullPage: true
  });
}

async function run(
  browser: Browser,
  app: (typeof APPS)[number],
  size: (typeof SIZES)[number],
  scheme: (typeof SCHEMES)[number]
) {
  const c = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    colorScheme: scheme
  });
  const p = await c.newPage();
  await p.goto(`${app.base}/`);
  await p.getByRole('button', { name: 'Try it alone first' }).click();
  await p.locator('p[role="note"]:visible').first().waitFor();
  await p.waitForTimeout(500);
  await p.goto(`${app.base}${app.listRoute}`);
  await p.waitForTimeout(500);
  const link = p.locator(app.detail).first();
  const detailHref = (await link.count())
    ? await link.getAttribute('href', { timeout: 3000 })
    : null;
  const routes = [...app.fixed];
  if (detailHref) routes.splice(1, 0, detailHref);
  for (const route of routes) {
    await p.goto(`${app.base}${route}`);
    await snap(p, app.name, route, size.tag, scheme);
  }
  await c.close();
}

mkdirSync(out, { recursive: true });
for (const app of APPS) {
  for (const size of SIZES) {
    for (const scheme of SCHEMES) {
      test(`${round} ${app.name} ${size.tag} ${scheme}`, async ({ browser }) => {
        await run(browser, app, size, scheme);
      });
    }
  }
}

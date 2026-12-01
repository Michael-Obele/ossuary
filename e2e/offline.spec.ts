import { expect, test, type Browser, type Page } from '@playwright/test';

// Each route is opened once online so the service worker installs and caches the shell.
// The network is then cut and every route is opened again. Records live in IndexedDB, so a
// route that renders its heading offline works without a connection.
const APPS = [
  {
    name: 'visits',
    base: 'http://localhost:5181',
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
    ],
    // A real patient id is made online first, so the detail route shows a record.
    dynamic: true
  },
  {
    name: 'tally',
    base: 'http://localhost:5182',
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
    ],
    // No record exists here, so the detail route is checked with an unknown id.
    dynamic: false
  }
];

async function waitForWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  // A first load is not controlled until the worker claims the page, so reload once.
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload();
    await page.evaluate(() => navigator.serviceWorker.ready);
  }
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
}

async function addPatient(page: Page, base: string): Promise<string> {
  await page.goto(`${base}/patients/new`);
  await page.locator('#name').fill('Offline Patient');
  await page.getByLabel('Female').check();
  await page.locator('#years').fill('3');
  await page.locator('#months').fill('4');
  await page.locator('#village').fill('Demo village');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page).toHaveURL(/\/patients\/[^/]+$/);
  return new URL(page.url()).pathname;
}

async function checkOffline(browser: Browser, app: (typeof APPS)[number]) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url}`);
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${app.base}/`);
    await waitForWorker(page);
    const routes = [...app.routes];
    if (app.dynamic) {
      // Patients can only be added inside a circle, so start one first.
      await page.goto(`${app.base}/circle`);
      await page.getByRole('button', { name: 'Start a circle' }).click();
      await page.locator('#circle-name').fill('Demo circle');
      await page.locator('#device-name').fill('Device A');
      await page.getByRole('button', { name: 'Start this circle' }).click();
      await expect(page.locator('#pair-link')).toHaveValue(/\/join#/);
      routes.push(await addPatient(page, app.base));
    } else routes.push('/customers/unknown-customer');

    await context.setOffline(true);
    for (const route of routes) {
      const response = await page.goto(`${app.base}${route}`);
      expect(response?.ok(), `${route} status offline`).toBe(true);
      await expect(page.locator('h1').first(), `${route} heading offline`).toBeAttached();
    }
    expect(errors, 'console and page errors offline').toEqual([]);
  } finally {
    await context.close();
  }
}

test('visits opens every route offline after one online visit', async ({ browser }) => {
  await checkOffline(browser, APPS[0]);
});

test('tally opens every route offline after one online visit', async ({ browser }) => {
  await checkOffline(browser, APPS[1]);
});

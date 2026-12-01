import { expect, test, type Browser, type Page } from '@playwright/test';

// Two isolated contexts stand in for two phones. Each has its own IndexedDB, so the only
// way records move is the Text tab of the sync screen, as a person would carry them.
const VISITS = 'http://localhost:5181';

async function device(browser: Browser, name: string) {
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
    if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.origin !== VISITS)
      foreign.push(r.url());
  });
  return { name, context, page, errors, foreign };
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

async function addPatient(page: Page, name: string) {
  await page.goto(`${VISITS}/patients/new`);
  await page.locator('#name').fill(name);
  await page.getByLabel('Female').check();
  await page.locator('#years').fill('3');
  await page.locator('#months').fill('4');
  await page.locator('#village').fill('Demo village');
  await page.getByRole('button', { name: 'Save patient' }).click();
  await expect(page).toHaveURL(/\/patients\/[^/]+$/);
}

async function patientNames(page: Page): Promise<string[]> {
  await page.goto(`${VISITS}/`);
  await expect(page.getByText(/patients?$/).first()).toBeVisible();
  const names = await page.locator('a[href^="/patients/"] .font-medium').allTextContents();
  return names.sort();
}

// The sync screen starts from /sync. A full load resets the screen state.
async function syncFresh(page: Page) {
  await page.goto(`${VISITS}/sync`);
  await expect(page.locator('#sync-title')).toBeVisible();
}

test('two Visits devices converge over the Text tab in both directions', async ({ browser }) => {
  const a = await device(browser, 'A');
  const b = await device(browser, 'B');
  try {
    // Device A starts a circle. The pairing link is read from the join field.
    await a.page.goto(`${VISITS}/circle`);
    await a.page.getByRole('button', { name: 'Start a circle' }).click();
    await a.page.locator('#circle-name').fill('Demo circle');
    await a.page.locator('#device-name').fill('Device A');
    await a.page.getByRole('button', { name: 'Start this circle' }).click();
    const link = await a.page.locator('#pair-link').inputValue();
    expect(link).toContain('/join#');

    // Device B joins by opening the link.
    await b.page.goto(link);
    await b.page.locator('#join-device').fill('Device B');
    await b.page.getByRole('button', { name: 'Join this circle' }).click();
    await expect(b.page).toHaveURL(`${VISITS}/`);

    // Direction 1: A adds a patient, B asks, A answers.
    await addPatient(a.page, 'Demo Patient One');

    await syncFresh(b.page);
    await b.page.getByRole('button', { name: 'Ask for updates' }).click();
    await b.page.getByRole('button', { name: 'Text', exact: true }).click();
    const request = await sentText(b.page);

    await syncFresh(a.page);
    await a.page.getByRole('button', { name: 'Answer a request' }).click();
    await a.page.getByRole('button', { name: 'Text', exact: true }).click();
    await pasteText(a.page, request);
    const answer = await sentText(a.page);

    await b.page.getByRole('button', { name: 'Text', exact: true }).click();
    await b.page.getByRole('button', { name: 'Bring in the answer' }).click();
    await pasteText(b.page, answer);
    await expect(b.page.getByRole('heading', { level: 2, name: 'All done' })).toBeVisible();

    expect(await patientNames(b.page)).toEqual(['Demo Patient One']);
    expect(await patientNames(a.page)).toEqual(['Demo Patient One']);

    // Direction 2: B adds a patient, A asks, B answers.
    await addPatient(b.page, 'Demo Patient Two');

    await syncFresh(a.page);
    await a.page.getByRole('button', { name: 'Ask for updates' }).click();
    await a.page.getByRole('button', { name: 'Text', exact: true }).click();
    const request2 = await sentText(a.page);

    await syncFresh(b.page);
    await b.page.getByRole('button', { name: 'Answer a request' }).click();
    await b.page.getByRole('button', { name: 'Text', exact: true }).click();
    await pasteText(b.page, request2);
    const answer2 = await sentText(b.page);

    await a.page.getByRole('button', { name: 'Text', exact: true }).click();
    await a.page.getByRole('button', { name: 'Bring in the answer' }).click();
    await pasteText(a.page, answer2);
    await expect(a.page.getByRole('heading', { level: 2, name: 'All done' })).toBeVisible();

    const namesA = await patientNames(a.page);
    const namesB = await patientNames(b.page);
    expect(namesA).toEqual(['Demo Patient One', 'Demo Patient Two']);
    expect(namesB).toEqual(namesA);

    expect(a.errors, 'console errors on device A').toEqual([]);
    expect(b.errors, 'console errors on device B').toEqual([]);
    expect(a.foreign, 'requests to other origins on device A').toEqual([]);
    expect(b.foreign, 'requests to other origins on device B').toEqual([]);
    expect(await a.context.cookies(), 'cookies on device A').toEqual([]);
    expect(await b.context.cookies(), 'cookies on device B').toEqual([]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

import { expect, test, type Browser, type Page } from '@playwright/test';

// Same shape as two-devices.spec.ts (Visits). Two isolated contexts stand in for two phones,
// and records move only through the Text tab of the sync screen.
const TALLY = 'http://localhost:5182';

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
    if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.origin !== TALLY)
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

// Cash sale: no customer needed. The item name makes each entry easy to tell apart.
async function addEntry(page: Page, amount: string, item: string) {
  await page.goto(`${TALLY}/entries/new`);
  await page.getByRole('button', { name: 'Cash sale', exact: true }).click();
  await page.locator('#amount').fill(amount);
  await page.locator('#item').fill(item);
  await page.getByRole('button', { name: 'Save entry' }).click();
  await expect(page).toHaveURL(`${TALLY}/`);
}

// Today's list. Each entry row names its item, so the item text is what both devices must agree on.
async function entryItems(page: Page): Promise<string[]> {
  await page.goto(`${TALLY}/`);
  await expect(page.getByRole('heading', { level: 2, name: 'Entries' })).toBeVisible();
  const rows = page.locator('ul.flex.flex-col.gap-2 > li .text-sm.text-muted-foreground');
  await expect(rows.first()).toBeAttached();
  const items = await rows.allTextContents();
  // The row reads "time, item". The time has no comma, so the item is the last part.
  return items.map((t) => t.split(', ').pop()?.trim() ?? '').sort();
}

// The sync screen starts from /sync. A full load resets the screen state.
async function syncFresh(page: Page) {
  await page.goto(`${TALLY}/sync`);
  await expect(page.locator('#sync-title')).toBeVisible();
}

test('two Tally devices converge over the Text tab in both directions', async ({ browser }) => {
  const a = await device(browser, 'A');
  const b = await device(browser, 'B');
  try {
    // Device A starts a circle. The pairing link is read from the join field.
    await a.page.goto(`${TALLY}/circle`);
    await a.page.getByRole('button', { name: 'Start a circle' }).click();
    await a.page.locator('#circle-name').fill('Demo till');
    await a.page.locator('#device-name').fill('Device A');
    await a.page.getByRole('button', { name: 'Start this circle' }).click();
    const link = await a.page.locator('#pair-link').inputValue();
    expect(link).toContain('/join#');

    // Device B joins by opening the link.
    await b.page.goto(link);
    await b.page.locator('#join-device').fill('Device B');
    await b.page.getByRole('button', { name: 'Join this circle' }).click();
    await expect(b.page).toHaveURL(`${TALLY}/`);

    // Direction 1: A records a sale, B asks, A answers.
    await addEntry(a.page, '1500.50', 'Demo tomatoes');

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

    expect(await entryItems(b.page)).toEqual(['Demo tomatoes']);
    expect(await entryItems(a.page)).toEqual(['Demo tomatoes']);

    // Direction 2: B records a sale, A asks, B answers.
    await addEntry(b.page, '800', 'Demo beans');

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

    const itemsA = await entryItems(a.page);
    const itemsB = await entryItems(b.page);
    expect(itemsA).toEqual(['Demo beans', 'Demo tomatoes']);
    expect(itemsB).toEqual(itemsA);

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

import { expect, test, type Page } from '@playwright/test';
import { TALLY, device, getRecords, joinByLink, startCircle } from './support/flow';

// Same shape as two-devices.spec.ts (Visits). Two isolated contexts stand in for two phones,
// and records move only through the Text tab of the sync screen.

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

// A device in a circle can reach "Add another device" from the nav, and the Danger zone starts closed.
test('a Tally device in a circle reaches Add another device from the Circle tab', async ({
  browser
}) => {
  const a = await device(browser, TALLY, 'A');
  try {
    await startCircle(a.page, TALLY, 'Demo till', 'Device A');
    await a.page.goto(`${TALLY}/`);
    await a.page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Circle' })
      .click();
    await expect(a.page).toHaveURL(`${TALLY}/circle`);
    await expect(a.page.getByRole('button', { name: 'Add another device' })).toBeVisible();
    await expect(a.page.locator('details')).not.toHaveAttribute('open', '');

    expect(a.errors, 'console errors on device A').toEqual([]);
    expect(a.foreign, 'requests to other origins on device A').toEqual([]);
    expect(await a.context.cookies(), 'cookies on device A').toEqual([]);
  } finally {
    await a.context.close();
  }
});

test('two Tally devices converge over the Text tab in both directions', async ({ browser }) => {
  const a = await device(browser, TALLY, 'A');
  const b = await device(browser, TALLY, 'B');
  try {
    // Device A starts a circle. The pairing link is read from the join field.
    const link = await startCircle(a.page, TALLY, 'Demo till', 'Device A');
    expect(link).toContain('/join#');

    // Device B joins by opening the link.
    await joinByLink(b.page, TALLY, link, 'Device B');

    // Direction 1: A records a sale, B asks, A answers.
    await addEntry(a.page, '1500.50', 'Demo tomatoes');
    await getRecords(b.page, a.page, TALLY);

    expect(await entryItems(b.page)).toEqual(['Demo tomatoes']);
    expect(await entryItems(a.page)).toEqual(['Demo tomatoes']);

    // Direction 2: B records a sale, A asks, B answers.
    await addEntry(b.page, '800', 'Demo beans');
    await getRecords(a.page, b.page, TALLY);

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

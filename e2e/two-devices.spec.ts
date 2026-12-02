import { expect, test, type Page } from '@playwright/test';
import { VISITS, device, getRecords, joinByLink, startCircle } from './support/flow';

// Two isolated contexts stand in for two phones. Each has its own IndexedDB, so the only
// way records move is the Text tab of the sync screen, as a person would carry them.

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

test('two Visits devices converge over the Text tab in both directions', async ({ browser }) => {
  const a = await device(browser, VISITS, 'A');
  const b = await device(browser, VISITS, 'B');
  try {
    // Device A starts a circle. The pairing link is read from the join field.
    const link = await startCircle(a.page, VISITS, 'Demo circle', 'Device A');
    expect(link).toContain('/join#');

    // Device B joins by opening the link.
    await joinByLink(b.page, VISITS, link, 'Device B');

    // Direction 1: A adds a patient, B asks, A answers.
    await addPatient(a.page, 'Demo Patient One');
    await getRecords(b.page, a.page, VISITS);

    expect(await patientNames(b.page)).toEqual(['Demo Patient One']);
    expect(await patientNames(a.page)).toEqual(['Demo Patient One']);

    // Direction 2: B adds a patient, A asks, B answers.
    await addPatient(b.page, 'Demo Patient Two');
    await getRecords(a.page, b.page, VISITS);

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

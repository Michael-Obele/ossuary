import { expect, test } from '@playwright/test';
import { VISITS, device, startCircle } from './support/flow';

// The Danger zone holds the Leave circle form. It must start closed, so nothing is one tap away.
test('the Visits Danger zone starts closed on the Circle screen', async ({ browser }) => {
  const a = await device(browser, VISITS, 'A');
  try {
    await startCircle(a.page, VISITS, 'Demo visits', 'Device A');
    await a.page.goto(`${VISITS}/circle`);
    const zone = a.page.locator('details', { hasText: 'Danger zone' });
    await expect(zone).toBeVisible();
    await expect(zone).not.toHaveAttribute('open', '');
    await expect(a.page.getByLabel('Circle name')).toBeHidden();

    expect(a.errors, 'console errors on device A').toEqual([]);
    expect(a.foreign, 'requests to other origins on device A').toEqual([]);
    expect(await a.context.cookies(), 'cookies on device A').toEqual([]);
  } finally {
    await a.context.close();
  }
});

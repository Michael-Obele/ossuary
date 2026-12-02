import { expect, test, type Page } from '@playwright/test';
import {
  TALLY,
  VISITS,
  device,
  getRecords,
  joinByLink,
  startCircle,
  withCamera,
  withoutCamera
} from './support/flow';

// The sync screen after joining: which button leads, what the success card says after one
// direction and after two, what a reload keeps, and what moves (and stops) with motion.
const APPS = [
  { name: 'visits', base: VISITS, calm: false },
  { name: 'tally', base: TALLY, calm: true }
];

const MATCH = 'Both devices have the same records.';
const animations = (page: Page) => page.evaluate(() => document.getAnimations().length);

for (const app of APPS) {
  test(`${app.name}: names, first button, tabs, and the success card over two directions`, async ({
    browser
  }) => {
    const a = await device(browser, app.base, 'A');
    const b = await device(browser, app.base, 'B');
    try {
      const link = await startCircle(a.page, app.base, 'Demo circle', 'Device A');
      await joinByLink(b.page, app.base, link, 'Device B');

      // The old words are gone, and a joined device leads with Get.
      const get = b.page.getByRole('button', { name: 'Get records from another device' });
      const send = b.page.getByRole('button', { name: 'Send my records to another device' });
      await expect(get).toHaveClass(/bg-primary/);
      await expect(send).not.toHaveClass(/bg-primary/);
      await expect(b.page.getByText('Ask for updates')).toHaveCount(0);
      await expect(b.page.getByText('Answer a request')).toHaveCount(0);

      // The tabs name when each one fits. The camera is not listed here, so Text opens first.
      await withoutCamera(b.page);
      await b.page.goto(`${app.base}/sync`);
      await b.page.getByRole('button', { name: 'Get records from another device' }).click();
      await expect(b.page.getByRole('button', { name: 'Text', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      await expect(b.page.getByText('Best when the devices sit side by side.')).toBeVisible();
      await expect(b.page.getByText('Best when you can pass a file by any app.')).toBeVisible();
      await expect(
        b.page.getByText('Best when all you have is a chat or text messages.')
      ).toBeVisible();

      // Direction 1: B gets from A.
      await getRecords(b.page, a.page, app.base);
      const card = b.page.getByRole('group', { name: 'Who the records moved between' });
      await expect(card).toContainText('This device');
      await expect(card).toContainText('Device B');
      await expect(card).toContainText('Device A');
      await expect(b.page.getByText('Records came from Device A to Device B.')).toBeVisible();
      await expect(
        b.page.getByRole('button', { name: 'Now do the other direction' })
      ).toBeVisible();
      await expect(b.page.getByText(MATCH)).toHaveCount(0);
      // Visits draws its line once. Tally keeps still.
      if (app.calm) expect(await animations(b.page)).toBe(0);
      else expect(await animations(b.page)).toBeGreaterThan(0);

      // The sending device finishes too, and sees its own side of the same pass.
      await a.page.getByRole('button', { name: 'I am done sending' }).click();
      await expect(a.page.getByText('Records went from Device A to Another device.')).toBeVisible();
      await expect(
        a.page.getByRole('button', { name: 'Now do the other direction' })
      ).toBeVisible();
      await expect(a.page.getByText(MATCH)).toHaveCount(0);

      // A reload keeps what is needed to say "same records" later, and leads with Send.
      await b.page.goto(`${app.base}/sync`);
      await expect(
        b.page.getByRole('button', { name: 'Send my records to another device' })
      ).toHaveClass(/bg-primary/);
      await expect(
        b.page.getByRole('button', { name: 'Get records from another device' })
      ).not.toHaveClass(/bg-primary/);

      // Direction 2: A gets from B. Reduced motion stops every animation on the card.
      await a.page.emulateMedia({ reducedMotion: 'reduce' });
      await getRecords(a.page, b.page, app.base);
      await expect(
        a.page.getByRole('heading', { level: 2, name: 'Both devices match' })
      ).toBeVisible();
      await expect(a.page.getByText(MATCH)).toBeVisible();
      await expect(a.page.getByRole('button', { name: 'Now do the other direction' })).toHaveCount(
        0
      );
      expect(await animations(a.page), 'running animations under reduced motion').toBe(0);

      // The sending device says the same after its second direction.
      await b.page.getByRole('button', { name: 'I am done sending' }).click();
      await expect(b.page.getByText(MATCH)).toBeVisible();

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
}

test('visits: a device with a camera opens on the Camera tab, and speed sits under More options', async ({
  browser
}) => {
  const a = await device(browser, VISITS, 'A');
  try {
    await withCamera(a.page);
    await startCircle(a.page, VISITS, 'Demo circle', 'Device A');
    await a.page.goto(`${VISITS}/sync`);
    await a.page.getByRole('button', { name: 'Get records from another device' }).click();
    await expect(a.page.getByRole('button', { name: 'Camera', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(a.page.getByLabel('Speed')).toBeHidden();
    await a.page.locator('summary', { hasText: 'More options' }).click();
    await expect(a.page.getByLabel('Speed')).toBeVisible();
  } finally {
    await a.context.close();
  }
});

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const ORIGIN = 'https://ossuary.test';

test('IdbStore passes the shared store contract in a browser', async ({ page }) => {
  const out = mkdtempSync(path.join(tmpdir(), 'ossuary-idb-'));
  execFileSync(
    'bun',
    [
      'build',
      path.join(import.meta.dirname, 'idb-page.ts'),
      '--outdir',
      out,
      '--target',
      'browser'
    ],
    { stdio: 'inherit' }
  );
  const js = readFileSync(path.join(out, 'idb-page.js'), 'utf8');
  // A fulfilled http origin gives IndexedDB a real origin; about:blank has none.
  await page.route(`${ORIGIN}/**`, (route) => {
    const url = new URL(route.request().url());
    return url.pathname === '/idb-page.js'
      ? route.fulfill({ contentType: 'text/javascript', body: js })
      : route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><script type="module" src="/idb-page.js"></script>'
        });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => '__idbResults' in window);
  const results = await page.evaluate(
    () =>
      (window as unknown as { __idbResults: { name: string; ok: boolean; error?: string }[] })
        .__idbResults
  );
  expect(results.length).toBeGreaterThan(0);
  expect(results.filter((r) => !r.ok)).toEqual([]);
});

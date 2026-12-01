import { chromium } from '@playwright/test';
const out = {};
const browser = await chromium.launch({ executablePath: '/home/node/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome' });
for (const [app, port] of [['visits', 5181], ['tally', 5182]]) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/lab`, { waitUntil: 'networkidle' });
  const theme = await page.evaluate(() => {
    const s = document.querySelector('section.lab') ?? document.querySelector('section');
    const cs = getComputedStyle(s);
    const body = getComputedStyle(document.body);
    return { bodyBg: body.backgroundColor, sectionBg: cs.backgroundColor, font: cs.fontFamily };
  });
  const drop = page.getByLabel(/Lost in transit/);
  await drop.fill('40');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('button[disabled]') , null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const status = await page.getByRole('status').allTextContents();
  const cutBtn = page.getByRole('button', { name: /Cut the link|Restore the link/ });
  const labelBefore = await cutBtn.textContent();
  await cutBtn.click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForTimeout(3000);
  const afterCut = await page.getByRole('status').allTextContents();
  await page.getByRole('button', { name: /Restore the link/ }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForTimeout(3000);
  const restored = await page.getByRole('status').allTextContents();
  out[app] = { theme, errors, drop: await drop.inputValue(), labelBefore, statusAt40: status.map(s=>s.trim()).filter(Boolean), afterCut: afterCut.map(s=>s.trim()).filter(Boolean), restored: restored.map(s=>s.trim()).filter(Boolean), screenshot: `.kiro/reports/m6-21-11-lab-${app}.png` };
  await page.screenshot({ path: out[app].screenshot, fullPage: true });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 2));

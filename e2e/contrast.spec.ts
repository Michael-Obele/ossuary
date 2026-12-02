import { expect, test, type Page } from '@playwright/test';
import { TALLY, VISITS } from './support/flow';

// Contrast of every foreground and background token pair, light and dark, in both apps.
// Text pairs need 4.5 to 1. Borders, inputs and focus rings need 3 to 1 (docs/ux.md, Requirement 4.2).
const APPS = [
  { name: 'visits', base: VISITS },
  { name: 'tally', base: TALLY }
];

const TEXT_PAIRS: Array<[string, string]> = [
  ['--foreground', '--background'],
  ['--card-foreground', '--card'],
  ['--popover-foreground', '--popover'],
  ['--primary-foreground', '--primary'],
  ['--secondary-foreground', '--secondary'],
  ['--accent-foreground', '--accent'],
  ['--muted-foreground', '--background'],
  ['--muted-foreground', '--muted'],
  ['--destructive', '--background'],
  // The welcome card's link text and the success card's check mark use the brand colour.
  ['--primary', '--card'],
  ['--primary', '--background']
];

const EDGE_PAIRS: Array<[string, string]> = [
  ['--border', '--background'],
  ['--input', '--background'],
  ['--ring', '--background']
];

// Reads each token as sRGB. The browser converts oklch() when a canvas paints it.
async function readRatios(page: Page, pairs: Array<[string, string]>) {
  return page.evaluate((list) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('no 2d canvas');
    const style = getComputedStyle(document.documentElement);
    const toRgb = (token: string): [number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = style.getPropertyValue(token).trim();
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const lum = ([r, g, b]: [number, number, number]) => {
      const f = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    return list.map(([fg, bg]) => {
      const a = lum(toRgb(fg));
      const b = lum(toRgb(bg));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return { fg, bg, ratio: Math.round(ratio * 100) / 100 };
    });
  }, pairs);
}

async function setTheme(page: Page, dark: boolean) {
  await page.evaluate((isDark) => document.documentElement.classList.toggle('dark', isDark), dark);
}

for (const app of APPS) {
  test(`${app.name}: every token pair meets its contrast target in light and dark`, async ({
    page
  }) => {
    await page.goto(`${app.base}/about`);
    await expect(page.locator('main').first()).toBeAttached();
    const report: string[] = [];
    const failures: string[] = [];
    for (const [label, dark] of [
      ['light', false],
      ['dark', true]
    ] as const) {
      await setTheme(page, dark);
      const text = await readRatios(page, TEXT_PAIRS);
      const edge = await readRatios(page, EDGE_PAIRS);
      for (const r of text) {
        const line = `${app.name} ${label}: ${r.fg} on ${r.bg} = ${r.ratio}:1 (text 4.5)`;
        report.push(line);
        if (r.ratio < 4.5) failures.push(line);
      }
      for (const r of edge) {
        const line = `${app.name} ${label}: ${r.fg} on ${r.bg} = ${r.ratio}:1 (edge 3)`;
        report.push(line);
        if (r.ratio < 3) failures.push(line);
      }
    }
    console.log(report.join('\n'));
    expect(failures, 'pairs below target').toEqual([]);
  });
}

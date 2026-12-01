import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/routes/layout.css', import.meta.url), 'utf8');

const block = (selector: RegExp): Record<string, string> => {
	const body = css.match(selector)?.[1] ?? '';
	return Object.fromEntries(
		[...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]])
	);
};
const light = block(/:root\s*{([^}]*)}/);
const dark = { ...light, ...block(/\.dark\s*{([^}]*)}/) };

const clamp = (c: number) => Math.min(1, Math.max(0, c));
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

// OKLCH to sRGB (Ottosson), then WCAG relative luminance.
function luminance(token: string): number {
	const m = token.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
	if (!m) throw new Error(`not an oklch colour: ${token}`);
	const [L, C, h] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
	const a = C * Math.cos(h);
	const b = C * Math.sin(h);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const r = 4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s;
	const g = -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s;
	const bl = -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s;
	const [R, G, B] = [r, g, bl].map((x) => toLinear(toSrgb(clamp(x))));
	return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

const ratio = (fg: string, bg: string): number => {
	const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
	return (a + 0.05) / (b + 0.05);
};

// Text pairs need 4.5. Input outline and focus ring need 3 (WCAG 1.4.11).
const TEXT: [string, string][] = [
	['foreground', 'background'],
	['card-foreground', 'card'],
	['popover-foreground', 'popover'],
	['primary-foreground', 'primary'],
	['secondary-foreground', 'secondary'],
	['accent-foreground', 'accent'],
	['muted-foreground', 'background'],
	['muted-foreground', 'muted'],
	['muted-foreground', 'card'],
	['primary', 'background'],
	['destructive', 'background'],
	['warning', 'background']
];
const EDGE: [string, string][] = [
	['input', 'background'],
	['input', 'card'],
	['ring', 'background']
];

for (const [name, set] of [
	['light', light],
	['dark', dark]
] as const) {
	test(`${name} tokens: text pairs reach 4.5:1`, () => {
		for (const [fg, bg] of TEXT)
			expect(ratio(set[fg], set[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
	});
	test(`${name} tokens: input outline and focus ring reach 3:1`, () => {
		for (const [fg, bg] of EDGE)
			expect(ratio(set[fg], set[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(3);
	});
}

test('ratio of black on white is 21', () => {
	expect(ratio('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(21, 0);
});

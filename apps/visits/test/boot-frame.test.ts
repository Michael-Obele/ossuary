import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The still first frame in app.html must use the same colours as the theme, or the page flashes
// when the app takes over. This reads both files and compares the values.
const root = join(import.meta.dir, '..');
const html = readFileSync(join(root, 'src/app.html'), 'utf8');
const css = readFileSync(join(root, 'src/routes/layout.css'), 'utf8');

function tokens(selector: string): Record<string, string> {
	const block = new RegExp('^' + selector.replace('.', '\\.') + ' \\{([\\s\\S]*?)^\\}', 'm').exec(
		css
	);
	if (!block) throw new Error('no ' + selector + ' block');
	return Object.fromEntries(
		[...block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
	);
}

/** The value of a property inside the rule that starts with the selector. */
function boot(selector: string, property: string): string {
	const esc = selector.replace(/[.#]/g, '\\$&');
	const rule = new RegExp(esc + ' \\{([^}]*)\\}').exec(html);
	const value = rule && new RegExp('(?:^|[\\s;])' + property + ': ([^;]+);').exec(rule[1]);
	if (!value) throw new Error('no ' + property + ' in ' + selector);
	return value[1].trim();
}

describe('visits: the first frame matches the theme', () => {
	const light = tokens(':root');
	const dark = tokens('.dark');
	test('light colours', () => {
		expect(boot('#boot', 'background')).toBe(light.background);
		expect(boot('#boot', 'color')).toBe(light.foreground);
		expect(boot('#boot .bar', 'border-bottom')).toContain(light.border);
		expect(boot('#boot p', 'color')).toBe(light['muted-foreground']);
	});
	test('dark colours', () => {
		expect(boot('.dark #boot', 'background')).toBe(dark.background);
		expect(boot('.dark #boot', 'color')).toBe(dark.foreground);
		expect(boot('.dark #boot .bar', 'border-bottom-color')).toBe(dark.border);
		expect(boot('.dark #boot p', 'color')).toBe(dark['muted-foreground']);
	});
	test('it names the app and says what to do without JavaScript', () => {
		expect(html).toContain('<strong>Visits</strong>');
		expect(html).toContain('<noscript>');
		expect(html).toContain('needs JavaScript');
	});
});

import { describe, expect, test } from 'bun:test';
import {
	APK_TALLY,
	APK_VISITS,
	LINKS,
	PLACEHOLDER_URL,
	RELEASES_URL,
	TALLY_URL,
	VISITS_URL,
	isPlaceholder
} from '../src/lib/links';

describe('landing links', () => {
	test('every link is an https URL', () => {
		for (const [name, url] of Object.entries(LINKS)) {
			expect(url.startsWith('https://'), name).toBe(true);
			expect(() => new URL(url), name).not.toThrow();
		}
	});

	test('the APK links use the stable asset names under latest/download', () => {
		expect(APK_VISITS).toBe(`${RELEASES_URL}/latest/download/visits.apk`);
		expect(APK_TALLY).toBe(`${RELEASES_URL}/latest/download/tally.apk`);
	});

	test('the releases link is the page that lists every download', () => {
		expect(RELEASES_URL).toBe('https://github.com/Michael-Obele/ossuary/releases');
	});

	test('isPlaceholder tells the placeholder from a real address', () => {
		expect(isPlaceholder(PLACEHOLDER_URL)).toBe(true);
		expect(isPlaceholder('https://example.org/visits')).toBe(false);
	});

	// Run with LANDING_FINAL=1 in the release checklist. CI leaves it unset, so the placeholder
	// does not block a build today.
	test.skipIf(process.env.LANDING_FINAL !== '1')('no link holds the placeholder', () => {
		expect(isPlaceholder(VISITS_URL), 'VISITS_URL').toBe(false);
		expect(isPlaceholder(TALLY_URL), 'TALLY_URL').toBe(false);
		for (const [name, url] of Object.entries(LINKS)) {
			expect(isPlaceholder(url), name).toBe(false);
		}
	});
});

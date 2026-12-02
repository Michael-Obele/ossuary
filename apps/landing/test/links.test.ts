import { describe, expect, test } from 'bun:test';
import {
	APK_TALLY,
	APK_VISITS,
	LINKS,
	RELEASES_URL,
	TALLY_URL,
	VISITS_URL
} from '../src/lib/links';

describe('landing links', () => {
	test('every link is an https URL', () => {
		for (const [name, url] of Object.entries(LINKS)) {
			expect(url.startsWith('https://'), name).toBe(true);
			expect(() => new URL(url), name).not.toThrow();
		}
	});

	test('the web links open the live Netlify apps', () => {
		expect(VISITS_URL).toBe('https://oss-visits.netlify.app/');
		expect(TALLY_URL).toBe('https://oss-tally.netlify.app/');
	});

	test('the APK links use the stable asset names under latest/download', () => {
		expect(APK_VISITS).toBe(`${RELEASES_URL}/latest/download/visits.apk`);
		expect(APK_TALLY).toBe(`${RELEASES_URL}/latest/download/tally.apk`);
	});

	test('the releases link is the page that lists every download', () => {
		expect(RELEASES_URL).toBe('https://github.com/Michael-Obele/ossuary/releases');
	});
});

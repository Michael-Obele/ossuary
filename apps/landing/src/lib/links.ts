// Every outside link on the page lives here, so the release checklist has one file to check.
export const REPO_URL = 'https://github.com/Michael-Obele/ossuary';
export const RELEASES_URL = `${REPO_URL}/releases`;

// The live web apps, both on Netlify.
export const VISITS_URL = 'https://oss-visits.netlify.app/';
export const TALLY_URL = 'https://oss-tally.netlify.app/';

// Stable asset names, so "latest/download" keeps working across releases.
// The release workflow uploads visits.apk and tally.apk next to the versioned copies.
export const APK_VISITS = `${RELEASES_URL}/latest/download/visits.apk`;
export const APK_TALLY = `${RELEASES_URL}/latest/download/tally.apk`;

export const LINKS = { VISITS_URL, TALLY_URL, RELEASES_URL, APK_VISITS, APK_TALLY } as const;

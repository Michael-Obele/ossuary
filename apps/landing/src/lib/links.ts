// Every outside link on the page lives here, so the release checklist has one file to check.
export const REPO_URL = 'https://github.com/Michael-Obele/ossuary';
export const RELEASES_URL = `${REPO_URL}/releases`;

// The Netlify sites do not exist yet, and a guessed name may be taken. Until the owner gives the
// real addresses these two point at the repository page. Replace them, and the page drops
// the "link coming" labels by itself. Then run the release checklist with LANDING_FINAL=1.
export const PLACEHOLDER_URL = REPO_URL;
export const VISITS_URL = PLACEHOLDER_URL;
export const TALLY_URL = PLACEHOLDER_URL;

// Stable asset names, so "latest/download" keeps working across releases.
// The release workflow uploads visits.apk and tally.apk next to the versioned copies.
export const APK_VISITS = `${RELEASES_URL}/latest/download/visits.apk`;
export const APK_TALLY = `${RELEASES_URL}/latest/download/tally.apk`;

export const LINKS = { VISITS_URL, TALLY_URL, RELEASES_URL, APK_VISITS, APK_TALLY } as const;

/** True while a link still holds the placeholder. */
export const isPlaceholder = (url: string): boolean => url === PLACEHOLDER_URL;

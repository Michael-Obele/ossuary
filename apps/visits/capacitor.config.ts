import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'app.ossuary.visits',
	appName: 'Visits',
	// adapter-static writes the site to "build" (confirmed by `bun run --filter visits build`).
	// Build it with `bun run build:native` so no service worker or precache lands in the APK.
	webDir: 'build'
};

export default config;

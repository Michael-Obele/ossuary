import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vite';

// Changes on every build. It names the service worker cache and shows on About.
const buildId = `${new Date().toISOString().slice(0, 16)}-${Math.random().toString(36).slice(2, 8)}`;

const kitOptions: Parameters<typeof sveltekit>[0] = {
	// Absolute asset paths: the cached shell serves every deep link, so "./_app" would
	// resolve under /patients/ and fail to load.
	paths: { relative: false },
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	adapter: adapter({ fallback: 'index.html' })
};

const pwaOptions: Parameters<typeof withPwa>[1] = {
	// The root URL serves the same shell. vite preview answers /index.html with 404, which
	// stops the worker from installing, so the precache key is "/".
	kit: {
		adapterFallback: 'index.html',
		spa: { fallbackMapping: '/', fallbackRevision: () => Promise.resolve(buildId) },
		includeVersionFile: true
	},
	registerType: 'autoUpdate',
	// The app registers the worker itself from its root layout.
	injectRegister: false,
	manifest: {
		name: 'Visits',
		short_name: 'Visits',
		description: 'A community health visit log. Demo data only.',
		start_url: '/',
		scope: '/',
		display: 'standalone',
		lang: 'en',
		theme_color: '#006768',
		background_color: '#f7fbfb',
		icons: [
			{ src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
			{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
			{
				src: '/icon-maskable-192.png',
				sizes: '192x192',
				type: 'image/png',
				purpose: 'maskable'
			},
			{
				src: '/icon-maskable-512.png',
				sizes: '512x512',
				type: 'image/png',
				purpose: 'maskable'
			}
		]
	},
	// shortcut: no prerendered pages in an SPA, so the glob matches nothing; the fallback page is added by kit, upgrade if pages are prerendered.
	generateSW: { cacheId: buildId, globStrict: false, navigateFallback: '/' }
};

// `vite build --mode native` makes the Android app build: same app, no service worker, no precache.
export default defineConfig(({ mode }) => ({
	define: { __BUILD_ID__: JSON.stringify(buildId) },
	plugins: [
		tailwindcss(),
		mode === 'native' ? sveltekit(kitOptions) : withPwa(kitOptions, pwaOptions)
	],
	// Fixed port: a busy port fails instead of switching, so the URL never changes.
	server: { port: 5181, strictPort: true },
	preview: { port: 5181, strictPort: true }
}));

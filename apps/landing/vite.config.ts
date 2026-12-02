import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// No service worker, no manifest, no PWA plugin: this page only links out.
export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Prerendered pages, so the first paint has text and link previews work. No SPA fallback.
			adapter: adapter()
		})
	],
	// Fixed port: a busy port fails instead of switching, so the URL never changes.
	server: { port: 5183, strictPort: true },
	preview: { port: 5183, strictPort: true }
});

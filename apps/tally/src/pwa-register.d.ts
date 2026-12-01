// Types for the virtual module from @vite-pwa/sveltekit. Only the call the app makes.
declare module 'virtual:pwa-register' {
	export function registerSW(options?: { immediate?: boolean }): () => Promise<void>;
}

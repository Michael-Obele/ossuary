// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			saved?: 'visit';
		}
		// interface Platform {}
	}
	const __BUILD_ID__: string;
}

export {};

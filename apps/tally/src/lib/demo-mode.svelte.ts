import {
	DEMO_CIRCLE_NAME,
	defaultDeviceName,
	isDemoMode,
	isNative,
	setDemoMode,
	type LeaveIntent
} from '@ossuary/kit';
import { demoState } from '#lib/demo-state.svelte.js';
import { APP, ossuary } from '#lib/ossuary.js';

/**
 * Try it alone. This tab runs on a throwaway demo store, not on a circle (see the kit's
 * demo-mode.ts). Starting or leaving it reloads the page, so the right store opens cleanly.
 */
class DemoMode {
	/** True while this tab runs on the demo store. */
	on = $state(false);
	/** True from the first paint until the demo store has its made-up records. */
	preparing = $state(false);

	init(): void {
		this.on = isDemoMode(globalThis.localStorage, APP);
		this.preparing = this.on;
	}

	/** Gives a fresh demo store its one-device circle and its records. */
	async prepare(): Promise<void> {
		try {
			if (this.on && ossuary.status === 'no-circle') {
				await ossuary.create(DEMO_CIRCLE_NAME, defaultDeviceName(undefined, isNative()));
				await demoState.load();
			}
		} finally {
			this.preparing = false;
		}
	}

	/** False when the browser blocks storage, so the caller can say so. */
	start(): boolean {
		if (!setDemoMode(globalThis.localStorage, APP, true)) return false;
		location.assign('/');
		return true;
	}

	/** The demo store is empty and the mode is off. Open the real store where the person chose. */
	left(intent: LeaveIntent): void {
		demoState.forget();
		const to = intent === 'join' ? '/join' : '/circle';
		// A load of the same address with the same fragment would not reload, so ask for one.
		if (location.pathname === to) location.reload();
		else location.assign(`${to}${intent === 'join' ? location.hash : ''}`);
	}
}

export const demoMode = new DemoMode();

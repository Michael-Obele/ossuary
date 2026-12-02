import { ossuary } from '#lib/ossuary.js';
import { generateVisitsDemo } from '#lib/demo.js';

// shortcut: kept in localStorage, not the replica's meta table, because the kit does not expose
// meta to apps. Upgrade when the kit adds an app meta API. Leaving a circle clears the records,
// and stale keys are harmless: removing a key that does not exist writes nothing useful.
const STORE = 'ossuary-visits.demo';
const SEED = 2026;

interface Saved {
	on: boolean;
	patients: string[];
	visits: string[];
}

function read(): Saved {
	try {
		const raw = JSON.parse(globalThis.localStorage?.getItem(STORE) ?? 'null') as Saved | null;
		if (
			raw &&
			typeof raw.on === 'boolean' &&
			Array.isArray(raw.patients) &&
			Array.isArray(raw.visits)
		)
			return raw;
	} catch {
		// Bad or blocked storage: start with demo mode off.
	}
	return { on: false, patients: [], visits: [] };
}

class DemoState {
	#saved = $state<Saved>({ on: false, patients: [], visits: [] });
	/** True after `init()`, so the layout can wait for it. */
	ready = $state(false);

	init(): void {
		this.#saved = read();
		this.ready = true;
	}
	get on(): boolean {
		return this.#saved.on;
	}
	get patientKeys(): ReadonlySet<string> {
		return new Set(this.#saved.patients);
	}
	get count(): number {
		return this.#saved.patients.length + this.#saved.visits.length;
	}
	#save(next: Saved): void {
		this.#saved = next;
		try {
			globalThis.localStorage?.setItem(STORE, JSON.stringify(next));
		} catch {
			// Storage full or blocked: the demo still works until reload.
		}
	}

	/** Writes the demo records as normal ops. Keys are saved first so a crash can still be undone. */
	async load(now: Date = new Date()): Promise<void> {
		const demo = await generateVisitsDemo(SEED, now);
		const patients = demo.patients.map((p) => p.key);
		const visits = demo.visits.map((v) => v.key);
		this.#save({ on: true, patients, visits });
		const r = ossuary.replica;
		for (const p of demo.patients) await r.writeRecord('patient', p.key, p.fields);
		for (const v of demo.visits) await r.writeRecord('visit', v.key, v.fields);
	}

	/** Forgets the demo keys. The demo store itself is emptied by leaving the demo. */
	forget(): void {
		this.#save({ on: false, patients: [], visits: [] });
	}

	/** Deletes only the records this device made as demo data. */
	async remove(): Promise<void> {
		const r = ossuary.replica;
		for (const k of this.#saved.visits) await r.remove('visit', k);
		for (const k of this.#saved.patients) await r.remove('patient', k);
		this.#save({ on: false, patients: [], visits: [] });
	}
}

export const demoState = new DemoState();

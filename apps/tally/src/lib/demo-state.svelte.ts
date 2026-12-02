import { ossuary } from '#lib/ossuary.js';
import { generateTallyDemo } from '#lib/demo.js';

// shortcut: kept in localStorage, not the replica's meta table, because the kit does not expose
// app meta. Upgrade when the kit adds an app meta API, as Visits does.
const STORE = 'ossuary-tally.demo';
const SEED = 2026;

interface Saved {
	on: boolean;
	customers: string[];
	entries: string[];
}

const EMPTY: Saved = { on: false, customers: [], entries: [] };

function read(): Saved {
	try {
		const raw = JSON.parse(globalThis.localStorage?.getItem(STORE) ?? 'null') as Saved | null;
		if (
			raw &&
			typeof raw.on === 'boolean' &&
			Array.isArray(raw.customers) &&
			Array.isArray(raw.entries)
		)
			return raw;
	} catch {
		// Bad or blocked storage: start with demo mode off.
	}
	return { ...EMPTY };
}

class DemoState {
	#saved = $state<Saved>({ ...EMPTY });
	/** True after `init()`, so the layout can wait for it. */
	ready = $state(false);

	init(): void {
		this.#saved = read();
		this.ready = true;
	}
	get on(): boolean {
		return this.#saved.on;
	}
	get count(): number {
		return this.#saved.customers.length + this.#saved.entries.length;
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
		const demo = await generateTallyDemo(SEED, now);
		this.#save({
			on: true,
			customers: demo.customers.map((c) => c.key),
			entries: demo.entries.map((e) => e.key)
		});
		const r = ossuary.replica;
		for (const c of demo.customers) await r.writeRecord('customer', c.key, c.fields);
		for (const e of demo.entries) await r.writeRecord('entry', e.key, e.fields);
	}

	/** Forgets the demo keys. The demo store itself is emptied by leaving the demo. */
	forget(): void {
		this.#save({ ...EMPTY });
	}

	/** Deletes only the records this device made as demo data. */
	async remove(): Promise<void> {
		const r = ossuary.replica;
		for (const k of this.#saved.entries) await r.remove('entry', k);
		for (const k of this.#saved.customers) await r.remove('customer', k);
		this.#save({ ...EMPTY });
	}
}

export const demoState = new DemoState();

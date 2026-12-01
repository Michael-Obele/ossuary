import { ID_ALPHABET, RECORD_KEY_LENGTH } from '@ossuary/core';
import type { EntryType } from '#lib/collections.js';

export interface DemoCustomer {
	key: string;
	fields: { name: string };
}
export interface DemoEntry {
	key: string;
	fields: {
		type: EntryType;
		amountKobo: number;
		customerId?: string;
		item?: string;
		at: string;
		voided: false;
	};
}
export interface TallyDemo {
	customers: DemoCustomer[];
	entries: DemoEntry[];
}

export const DEMO_CUSTOMERS = 12;
export const DEMO_ENTRIES = 90;
const DAY_MS = 86_400_000;

// Hand-written fallback: the lazy faker chunk was 415,691 bytes, over the 400 KB limit
// (see .kiro/reports/m5-19-4.md). Names mix Yoruba and other Nigerian names.
const FIRST = [
	'Adaeze',
	'Adebayo',
	'Adunni',
	'Aisha',
	'Amina',
	'Anuoluwa',
	'Bisi',
	'Bola',
	'Chidi',
	'Chinedu',
	'Chioma',
	'Damilola',
	'Emeka',
	'Ese',
	'Fatima',
	'Folake',
	'Funmi',
	'Hauwa',
	'Ifeanyi',
	'Ifeoma',
	'Ibrahim',
	'Jide',
	'Kemi',
	'Kunle',
	'Ladi',
	'Musa',
	'Ngozi',
	'Nkechi',
	'Obinna',
	'Olu',
	'Remi',
	'Sade',
	'Sola',
	'Tayo',
	'Tunde',
	'Uche',
	'Yemi',
	'Zainab',
	'Yetunde',
	'Segun'
];
const LAST = [
	'Adeyemi',
	'Okafor',
	'Bello',
	'Ogunleye',
	'Eze',
	'Abubakar',
	'Balogun',
	'Nwosu',
	'Ibrahim',
	'Adewale',
	'Okonkwo',
	'Yusuf',
	'Afolabi',
	'Chukwu',
	'Danjuma',
	'Ajayi',
	'Olawale',
	'Umar',
	'Obi',
	'Salami',
	'Akinde',
	'Nnamdi',
	'Lawal',
	'Oyelaran',
	'Ogbu',
	'Musa',
	'Adebisi',
	'Igwe',
	'Sani',
	'Falade',
	'Onyeka',
	'Bakare',
	'Idowu',
	'Usman',
	'Okoro',
	'Ojo',
	'Aliyu',
	'Ezeani',
	'Oladipo',
	'Garba'
];
const ITEMS: Record<EntryType, readonly string[]> = {
	sale_cash: ['Rice, 5 kg', 'Tomatoes, basket', 'Palm oil, 5 litres', 'Sachet water, crate'],
	sale_credit: ['Beans, 10 kg', 'Garri, 25 kg bag', 'Onions, sack', 'Cooking gas, 6 kg'],
	payment: [],
	expense: ['Transport', 'Market levy', 'Loading porters', 'Shed rent']
};

/** Small seeded generator (mulberry32). Same seed gives the same numbers. */
function rng(seed: number) {
	let a = seed >>> 0;
	const next = (): number => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
	const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];
	return { next, int, pick };
}

/**
 * Same seed and `now` give the same records. Dates are built from `now` by hand, never from
 * the machine clock.
 */
export function generateTallyDemo(seed: number, now: Date): Promise<TallyDemo> {
	const r = rng(seed);
	const keys = new Set<string>();
	const newKey = (): string => {
		for (;;) {
			const k = Array.from({ length: RECORD_KEY_LENGTH }, () => ID_ALPHABET[r.int(0, 31)]).join('');
			if (!keys.has(k)) return (keys.add(k), k);
		}
	};

	const customers: DemoCustomer[] = [];
	for (let i = 0; i < DEMO_CUSTOMERS; i++) {
		customers.push({ key: newKey(), fields: { name: `${r.pick(FIRST)} ${r.pick(LAST)}` } });
	}

	const entries: DemoEntry[] = [];
	for (let i = 0; i < DEMO_ENTRIES; i++) {
		const x = r.next();
		const type: EntryType =
			x < 0.55 ? 'sale_cash' : x < 0.8 ? 'sale_credit' : x < 0.92 ? 'payment' : 'expense';
		const fields: DemoEntry['fields'] = {
			type,
			amountKobo: r.int(200, 45_000) * 100,
			at: new Date(now.getTime() - r.int(0, 14 * DAY_MS - 1)).toISOString(),
			voided: false
		};
		if (type === 'sale_credit' || type === 'payment') {
			fields.customerId = r.pick(customers).key;
		}
		if (ITEMS[type].length > 0) fields.item = r.pick(ITEMS[type]);
		entries.push({ key: newKey(), fields });
	}
	return Promise.resolve({ customers, entries });
}

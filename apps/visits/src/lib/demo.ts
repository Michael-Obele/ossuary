import { ID_ALPHABET, RECORD_KEY_LENGTH } from '@ossuary/core';
import { SYMPTOMS, type Symptom } from '#lib/collections.js';
import { birthDateFor } from '#lib/patient-form.js';

export interface DemoPatient {
	key: string;
	fields: { name: string; sex: 'f' | 'm'; birthDate: string; village: string; phone: string };
}
export interface DemoVisit {
	key: string;
	fields: {
		patientId: string;
		at: string;
		weightKg: number;
		tempC: number;
		muacMm?: number;
		symptoms: Symptom[];
		notes: string;
		referred: boolean;
		voided: false;
	};
}
export interface VisitsDemo {
	patients: DemoPatient[];
	visits: DemoVisit[];
}

export const DEMO_PATIENTS = 24;
export const DEMO_VISITS = 60;
const DAY_MS = 86_400_000;

const NOTES = [
	'Seen at home. Family doing well.',
	'Advised to give more fluids.',
	'Mother shown how to measure food portions.',
	'Next visit in one week.',
	'Fever started two days ago.',
	'Eating less than usual.',
	'Referred to the clinic for a check.',
	''
];

// Hand-written fallback: the lazy faker chunk was over 400 KB (see .kiro/reports/m4-17-4.md).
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
const VILLAGES = [
	'Abala',
	'Ibiono',
	'Fedare',
	'Gamajigo',
	'Bokodo',
	'Ilora',
	'Oke Ila',
	'Ayetoro',
	'Igbo Ora',
	'Ofa',
	'Ikire',
	'Egbe',
	'Oba',
	'Eruwa',
	'Idere',
	'Ikoyi Ile',
	'Ajaawa',
	'Lanlate',
	'Iseyin',
	'Saki'
];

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
function build(seed: number, now: Date): VisitsDemo {
	const r = rng(seed);
	const today = now.toISOString().slice(0, 10);
	const keys = new Set<string>();
	const newKey = (): string => {
		for (;;) {
			const k = Array.from({ length: RECORD_KEY_LENGTH }, () => ID_ALPHABET[r.int(0, 31)]).join('');
			if (!keys.has(k)) return (keys.add(k), k);
		}
	};
	const chance = (p: number): boolean => r.next() < p;

	const patients: DemoPatient[] = [];
	for (let i = 0; i < DEMO_PATIENTS; i++) {
		// The first 6 are under 5 years, so the MUAC band shows in the demo.
		const months = i < 6 ? r.int(3, 59) : r.int(60, 70 * 12);
		patients.push({
			key: newKey(),
			fields: {
				name: `${r.pick(FIRST)} ${r.pick(LAST)}`,
				sex: chance(0.5) ? 'f' : 'm',
				birthDate: birthDateFor(Math.floor(months / 12), months % 12, today),
				village: r.pick(VILLAGES),
				phone: `+234${String(r.int(0, 999_999_999)).padStart(9, '0')}8`
			}
		});
	}

	const visits: DemoVisit[] = [];
	for (let i = 0; i < DEMO_VISITS; i++) {
		// The first 24 visits give each patient one; the rest land on random patients.
		const p = i < DEMO_PATIENTS ? patients[i] : r.pick(patients);
		const [by, bm, bd] = p.fields.birthDate.split('-').map(Number);
		const [ty, tm, td] = today.split('-').map(Number);
		const months = (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0);
		const at = new Date(now.getTime() - r.int(0, 14 * DAY_MS - 1));
		const hot = chance(0.15);
		const tempC = hot ? r.int(380, 405) / 10 : r.int(360, 377) / 10;
		let muacMm: number | undefined;
		if (months >= 6 && months <= 59) {
			const x = r.next();
			muacMm = x < 0.04 ? r.int(90, 114) : x < 0.12 ? r.int(115, 124) : r.int(125, 160);
		}
		const symptoms = new Set<Symptom>();
		for (let n = r.int(hot ? 1 : 0, 3); n > 0; n--) symptoms.add(r.pick(SYMPTOMS));
		visits.push({
			key: newKey(),
			fields: {
				patientId: p.key,
				at: at.toISOString(),
				weightKg: months < 60 ? r.int(50, 180) / 10 : r.int(300, 900) / 10,
				tempC,
				...(muacMm === undefined ? {} : { muacMm }),
				symptoms: [...symptoms],
				notes: r.pick(NOTES),
				referred: chance(0.2),
				voided: false
			}
		});
	}
	return { patients, visits };
}

/** Async only to keep the signature the faker version had. */
export const generateVisitsDemo = (seed: number, now: Date): Promise<VisitsDemo> =>
	Promise.resolve(build(seed, now));

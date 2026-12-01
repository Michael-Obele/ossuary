import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import * as v from 'valibot';
import { Clock, MemoryStore, Replica } from '@ossuary/core';
import { collections } from '#lib/collections.js';
import { DEMO_PATIENTS, DEMO_VISITS, generateVisitsDemo } from '#lib/demo.js';

const DAY = 86_400_000;

// Property 2: same seed and date give the same output, all valid, none after the date.
test('Property 2: demo is deterministic and valid', async () => {
	await fc.assert(
		fc.asyncProperty(
			fc.integer({ min: 0, max: 1_000_000 }),
			fc.integer({ min: 1, max: 400 }),
			async (seed, daysAgo) => {
				const now = new Date(Date.now() - daysAgo * DAY);
				const a = await generateVisitsDemo(seed, now);
				const b = await generateVisitsDemo(seed, now);
				expect(b).toEqual(a);
				expect(a.patients.length).toBe(DEMO_PATIENTS);
				expect(a.visits.length).toBe(DEMO_VISITS);
				const day = now.toISOString().slice(0, 10);
				const keys = new Set(a.patients.map((p) => p.key));
				for (const p of a.patients) {
					expect(p.fields.birthDate <= day).toBe(true);
					expect(
						v.safeParse(v.partial(v.object(collections.patient.fields)), p.fields).success
					).toBe(true);
				}
				for (const x of a.visits) {
					expect(keys.has(x.fields.patientId)).toBe(true);
					expect(Date.parse(x.fields.at)).toBeLessThanOrEqual(now.getTime());
					expect(Date.parse(x.fields.at)).toBeGreaterThan(now.getTime() - 14 * DAY);
					expect(v.safeParse(v.partial(v.object(collections.visit.fields)), x.fields).success).toBe(
						true
					);
				}
			}
		),
		{ numRuns: 15 }
	);
}, 60_000);

test('demo records write as real ops and can be removed', async () => {
	const clock = await Clock.create({ dev: 'aaaaaaaa', now: () => Date.now() });
	const r = new Replica({ store: new MemoryStore(), deviceId: 'aaaaaaaa', clock, collections });
	const demo = await generateVisitsDemo(2026, new Date());
	for (const p of demo.patients) await r.writeRecord('patient', p.key, p.fields);
	for (const x of demo.visits) await r.writeRecord('visit', x.key, x.fields);
	expect((await r.records('visit')).length).toBe(DEMO_VISITS);
	for (const x of demo.visits) await r.remove('visit', x.key);
	for (const p of demo.patients) await r.remove('patient', p.key);
	expect((await r.records('patient')).length).toBe(0);
	expect((await r.records('visit')).length).toBe(0);
}, 60_000);

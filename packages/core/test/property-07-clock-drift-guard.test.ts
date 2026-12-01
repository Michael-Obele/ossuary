import { describe, expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { Clock } from '../src/hlc';
import { MAX_DRIFT_MS } from '../src/wire';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

const nowArb = fc.integer({ min: 0, max: 2 ** 40 });
const counterArb = fc.integer({ min: 0, max: 1000 });

describe('Property 7: Clock drift guard', () => {
  test('Property 7: a stamp more than 24 hours ahead is refused and changes nothing', async () => {
    await fc.assert(
      fc.asyncProperty(
        nowArb,
        fc.integer({ min: 1, max: 2 ** 30 }),
        counterArb,
        async (now, extra, counter) => {
          const saves: unknown[] = [];
          const clock = await Clock.create({
            dev: 'aaaaaaaa',
            now: () => now,
            save: (s) => void saves.push(s)
          });
          const before = clock.state;
          const r = await clock.receive({ wall: now + MAX_DRIFT_MS + extra, counter });
          expect(r).toEqual({ ok: false, reason: 'clock-drift' });
          expect(clock.state).toEqual(before);
          expect(saves).toEqual([]);
        }
      ),
      { numRuns: RUNS }
    );
  });

  test('Property 7: a stamp within the limit, including exactly 24 hours, is accepted', async () => {
    await fc.assert(
      fc.asyncProperty(
        nowArb,
        fc.integer({ min: -(2 ** 30), max: MAX_DRIFT_MS }),
        counterArb,
        async (now, ahead, counter) => {
          const clock = await Clock.create({ dev: 'aaaaaaaa', now: () => now });
          const r = await clock.receive({ wall: Math.max(0, now + ahead), counter });
          expect(r.ok).toBe(true);
        }
      ),
      { numRuns: RUNS }
    );
  });

  test('Property 7: the boundary is exact', async () => {
    const clock = await Clock.create({ dev: 'aaaaaaaa', now: () => 1000 });
    expect((await clock.receive({ wall: 1000 + MAX_DRIFT_MS, counter: 0 })).ok).toBe(true);
    const c2 = await Clock.create({ dev: 'aaaaaaaa', now: () => 1000 });
    expect((await c2.receive({ wall: 1001 + MAX_DRIFT_MS, counter: 0 })).ok).toBe(false);
  });
});

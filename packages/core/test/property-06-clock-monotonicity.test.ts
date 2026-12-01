import { describe, expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { Clock, compareStamp } from '../src/hlc';
import { MAX_DRIFT_MS } from '../src/wire';

const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? requested : 200;

// Each step moves physical time by a delta (it may go backwards), then ticks or receives.
const step = fc.oneof(
  fc.record({ kind: fc.constant('tick' as const), dt: fc.integer({ min: -5000, max: 5000 }) }),
  fc.record({
    kind: fc.constant('recv' as const),
    dt: fc.integer({ min: -5000, max: 5000 }),
    ahead: fc.integer({ min: -100000, max: MAX_DRIFT_MS }),
    counter: fc.integer({ min: 0, max: 1000 })
  })
);

describe('Property 6: Clock monotonicity', () => {
  test('Property 6: every state is strictly greater than the one before, and than a received stamp', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 2 ** 40 }),
        fc.array(step, { minLength: 1, maxLength: 40 }),
        async (start, steps) => {
          let t = start;
          const clock = await Clock.create({ dev: 'aaaaaaaa', now: () => t });
          let prev = clock.state;
          for (const s of steps) {
            t = Math.max(0, t + s.dt);
            if (s.kind === 'tick') {
              const stamp = await clock.tick();
              expect(compareStamp(stamp, { ...prev, dev: 'aaaaaaaa' })).toBe(1);
              expect({ wall: stamp.wall, counter: stamp.counter }).toEqual(clock.state);
            } else {
              const remote = { wall: Math.max(0, t + s.ahead), counter: s.counter };
              const r = await clock.receive(remote);
              expect(r.ok).toBe(true);
              expect(compareStamp(clock.state, prev)).toBe(1);
              expect(compareStamp(clock.state, remote)).toBe(1);
            }
            prev = clock.state;
          }
        }
      ),
      { numRuns: RUNS }
    );
  });

  test('Property 6: a restart begins at the greater of saved wall and now, and stays ahead', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 2 ** 40 }),
        fc.integer({ min: 0, max: 2 ** 40 }),
        fc.integer({ min: 0, max: 1000 }),
        async (savedWall, now, savedCounter) => {
          const saved = { wall: savedWall, counter: savedCounter };
          const clock = await Clock.create({ dev: 'bbbbbbbb', now: () => now, load: () => saved });
          expect(clock.state.wall).toBe(Math.max(savedWall, now));
          const stamp = await clock.tick();
          expect(compareStamp(stamp, saved)).toBe(1);
        }
      ),
      { numRuns: RUNS }
    );
  });

  test('Property 6: state is saved after every change', async () => {
    const saves: { wall: number; counter: number }[] = [];
    const clock = await Clock.create({
      dev: 'cccccccc',
      now: () => 10,
      save: (s) => void saves.push(s)
    });
    await clock.tick();
    await clock.receive({ wall: 20, counter: 3 });
    expect(saves).toEqual([
      { wall: 10, counter: 1 },
      { wall: 20, counter: 4 }
    ]);
  });
});

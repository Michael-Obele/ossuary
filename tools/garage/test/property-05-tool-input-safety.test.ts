import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { Garage, type Result } from '../src/state';
import { runChaos } from '../src/tools/chaos';
import { runCluster } from '../src/tools/cluster';
import { runSync } from '../src/tools/sync';

// Property 5: for any JSON passed to any tool, the handler returns a result with ok and never throws.
const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 200) : 100;

const handlers = [runCluster, runChaos, runSync] as const;
const ACTIONS = [
  'create',
  'reset',
  'status',
  'write',
  'remove',
  'set',
  'partition',
  'heal',
  'exchange',
  'settle',
  'digest',
  'assert_converged'
];
const KEYS = [
  'action',
  'replicas',
  'seed',
  'demo',
  'replica',
  'collection',
  'key',
  'field',
  'value',
  'drop',
  'duplicate',
  'reorder',
  'a',
  'b',
  'from',
  'to',
  'maxRounds'
];

// Mostly well-formed input, so the deeper branches run too.
const arbStructured = fc
  .tuple(
    fc.constantFrom(...ACTIONS),
    fc.dictionary(fc.constantFrom(...KEYS), fc.jsonValue(), { maxKeys: 6 })
  )
  .map(([action, o]) => ({ ...o, action }));

const arbInput = fc.oneof(fc.jsonValue(), arbStructured);

test('Property 5: every tool answers with ok and never throws', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 0, max: 2 ** 31 - 1 }),
      fc.array(arbInput, { minLength: 1, maxLength: 6 }),
      async (seed, inputs) => {
        const garage = new Garage();
        // Start with a real cluster half the time so actions reach the simulation.
        if (seed % 2 === 0) await runCluster(garage, { action: 'create', replicas: 2, seed });
        for (const input of inputs) {
          for (const handler of handlers) {
            const result: Result = await handler(garage, input);
            expect(typeof result.ok).toBe('boolean');
            expect(typeof result.message).toBe('string');
          }
        }
      }
    ),
    { numRuns: RUNS }
  );
});

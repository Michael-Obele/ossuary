import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { SimNetwork } from '../src/sim';
import { RUNS, arbChaos } from './support/sim-gen';

const step = fc.oneof(
  fc.record({ t: fc.constant('send' as const), from: fc.nat(2), to: fc.nat(2) }),
  fc.record({ t: fc.constant('receive' as const), from: fc.nat(2), to: fc.nat(2) }),
  fc.record({ t: fc.constant('cut' as const) }),
  fc.record({ t: fc.constant('heal' as const) }),
  fc.record({ t: fc.constant('chaos' as const), c: arbChaos() })
);

// Property 4: delivered = sent - dropped + duplicated - in flight, after every step.
test('Property 4: counters add up at every step', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 2 ** 31 - 1 }),
      fc.array(step, { maxLength: 60 }),
      (seed, steps) => {
        const names = ['a', 'b', 'c'];
        const net = new SimNetwork(seed);
        for (const s of steps) {
          if (s.t === 'send') net.send(names[s.from], names[s.to], new Uint8Array([1]));
          else if (s.t === 'receive') net.receive(names[s.from], names[s.to]);
          else if (s.t === 'cut') net.partition(['a'], ['b', 'c']);
          else if (s.t === 'heal') net.heal();
          else net.setChaos(s.c);

          const st = net.stats;
          expect(st.delivered).toBe(st.sent - st.dropped + st.duplicated - net.inFlight());
          expect(net.inFlight()).toBeGreaterThanOrEqual(0);
        }
      }
    ),
    { numRuns: RUNS }
  );
});

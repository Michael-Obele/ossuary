import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import { SimNetwork } from '../src/sim';
import { RUNS, arbChaos } from './support/sim-gen';

const text = (b: Uint8Array): string => new TextDecoder().decode(b);

// Property 3: no chunk crosses a partition until heal. Chunks held across the cut arrive after heal.
test('Property 3: a partition blocks every cross-group chunk until heal', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 2 ** 31 - 1 }),
      arbChaos(),
      fc
        .array(fc.boolean(), { minLength: 2, maxLength: 6 })
        .filter((s) => s.includes(true) && s.includes(false)),
      fc.array(fc.tuple(fc.nat(5), fc.nat(5)), { maxLength: 30 }),
      (seed, chaos, side, sends) => {
        const names = side.map((_, i) => `d${i}`);
        const groupA = names.filter((_, i) => side[i]);
        const groupB = names.filter((_, i) => !side[i]);
        const net = new SimNetwork(seed);
        net.setChaos({ ...chaos, drop: 0, duplicate: 0 });
        net.partition(groupA, groupB);

        const crossSent: string[] = [];
        for (const [x, y] of sends) {
          const from = names[x % names.length];
          const to = names[y % names.length];
          const msg = `${from}>${to}#${crossSent.length}`;
          net.send(from, to, new TextEncoder().encode(msg));
          if (side[x % names.length] !== side[y % names.length]) crossSent.push(msg);
        }

        for (const a of groupA)
          for (const b of groupB) {
            expect(net.receive(a, b)).toEqual([]);
            expect(net.receive(b, a)).toEqual([]);
          }

        net.heal();
        const arrived: string[] = [];
        for (const a of groupA)
          for (const b of groupB) {
            arrived.push(...net.receive(a, b).map(text), ...net.receive(b, a).map(text));
          }
        expect(arrived.sort()).toEqual([...crossSent].sort());
      }
    ),
    { numRuns: RUNS }
  );
});

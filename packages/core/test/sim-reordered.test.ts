import { expect, test } from 'bun:test';
import { SimNetwork } from '../src/sim';

// A chunk counts as reordered only when it lands ahead of a queued chunk.
test('reordered counts real swaps: none without reorder, some with it', () => {
  const plain = new SimNetwork(1);
  for (let i = 0; i < 20; i++) plain.send('a', 'b', new Uint8Array([i]));
  expect(plain.stats.reordered).toBe(0);

  const shuffled = new SimNetwork(1);
  shuffled.setChaos({ drop: 0, duplicate: 0, reorder: 100 });
  for (let i = 0; i < 20; i++) shuffled.send('a', 'b', new Uint8Array([i]));
  const { reordered, sent } = shuffled.stats;
  expect(reordered).toBeGreaterThan(0);
  expect(reordered).toBeLessThan(sent);
});

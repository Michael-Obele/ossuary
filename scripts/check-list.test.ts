import { expect, test } from 'bun:test';
import { checkList } from './check-list';

// The real stdio server, one tools/list over the wire.
test('the garage server lists exactly cluster, chaos and sync within 2 seconds', async () => {
  const result = await checkList();
  expect(result.problems).toEqual([]);
  expect(result.tools).toEqual(['cluster', 'chaos', 'sync']);
  expect(result.ms).toBeLessThanOrEqual(2000);
  expect(result.ok).toBe(true);
}, 10_000);

test('a missing server file fails instead of hanging', async () => {
  const result = await checkList('/nonexistent/server.ts', 2000);
  expect(result.ok).toBe(false);
}, 10_000);

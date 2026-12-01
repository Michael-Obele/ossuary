import { expect, test } from 'bun:test';
import { propertyFiles, runSoak } from './soak';

test('soak picks up the core property files, including the partition property', async () => {
  const files = await propertyFiles();
  expect(files).toContain('packages/core/test/sim-property-03-partition.test.ts');
  expect(files.every((f) => f.startsWith('packages/core/test/'))).toBe(true);
  expect(files.some((f) => f.endsWith('.test.ts') === false)).toBe(false);
});

// A short run proves the child process is wired and returns its exit code.
test('soak at 5 runs per property exits 0', async () => {
  const result = await runSoak(5);
  expect(result.exitCode).toBe(0);
  expect(result.files).toBeGreaterThan(0);
}, 300_000);

import { expect, test } from 'bun:test';
import { SKIPPED_TREE } from './check-repo';

test('the repo check skips the generated Capacitor web copies', () => {
  expect(SKIPPED_TREE.test('apps/visits/android/app/src/main/assets/public/index.html')).toBe(true);
  expect(SKIPPED_TREE.test('apps/tally/src/routes/+page.svelte')).toBe(false);
});

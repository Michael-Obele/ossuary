import { IdbStore } from '../../src/idb-store';
import { storeContract } from '../store-contract';

// Runs in a real browser page; the Playwright test reads window.__idbResults.
type Result = { name: string; ok: boolean; error?: string };
const results: Result[] = [];
for (const c of storeContract) {
  try {
    await c.run((name) => new IdbStore(name));
    results.push({ name: c.name, ok: true });
  } catch (e) {
    results.push({ name: c.name, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
}
(window as unknown as { __idbResults: Result[] }).__idbResults = results;

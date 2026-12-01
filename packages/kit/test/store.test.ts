import { describe, test } from 'bun:test';
import { MemoryStore, type StoragePort } from '@ossuary/core';
import { storeContract } from './store-contract';

describe('MemoryStore contract', () => {
  for (const c of storeContract) {
    test(c.name, async () => {
      // Same name gives the same store, which is what "reopen" means in memory.
      const stores = new Map<string, StoragePort>();
      await c.run((name) => {
        let s = stores.get(name);
        if (!s) stores.set(name, (s = new MemoryStore()));
        return s;
      });
    });
  }
});

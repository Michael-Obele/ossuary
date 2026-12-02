import { beforeAll, describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import {
  MemoryStore,
  defineCollections,
  newRecordKey,
  pairingLink,
  type Collections
} from '@ossuary/core';
import { registerRunes } from './support/svelte-runes';
import {
  DEMO_CIRCLE_NAME,
  LEAVE_DEMO,
  WELCOME,
  demoDbName,
  demoFlagKey,
  demoLeaveAllowed,
  isDemoMode,
  leaveDemo,
  setDemoMode,
  type FlagStorage
} from '../src/demo-mode';
import { BOOT_ID, removeBootFrame } from '../src/boot';

registerRunes();
type Own = typeof import('../src/ossuary.svelte');
let own: Own;
beforeAll(async () => {
  own = await import('../src/ossuary.svelte');
});

const cols: Collections = defineCollections({
  patient: { fields: { name: v.string(), age: v.number() }, required: ['name', 'age'] }
});

const memoryStorage = (): FlagStorage & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, val) => void map.set(k, val),
    removeItem: (k) => void map.delete(k)
  };
};

async function open() {
  const o = new own.Ossuary();
  await o.init('t', cols, { store: new MemoryStore(), now: () => 1_000_000 });
  return o;
}

describe('demo mode flag', () => {
  test('is per app, off by default, and survives bad storage', () => {
    const s = memoryStorage();
    expect(isDemoMode(s, 'visits')).toBe(false);
    expect(setDemoMode(s, 'visits', true)).toBe(true);
    expect(isDemoMode(s, 'visits')).toBe(true);
    expect(isDemoMode(s, 'tally')).toBe(false);
    expect(setDemoMode(s, 'visits', false)).toBe(true);
    expect(s.map.has(demoFlagKey('visits'))).toBe(false);
    const blocked = () => {
      throw new Error('blocked');
    };
    const broken: FlagStorage = { getItem: blocked, setItem: blocked, removeItem: blocked };
    expect(isDemoMode(broken, 'visits')).toBe(false);
    expect(setDemoMode(broken, 'visits', true)).toBe(false);
    expect(setDemoMode(undefined, 'visits', true)).toBe(false);
  });

  test('the demo store has its own name', () => {
    expect(demoDbName('ossuary-visits')).toBe('ossuary-visits-demo');
  });

  test('the confirm word ignores case and outer spaces, and nothing else passes', () => {
    expect(demoLeaveAllowed(' Demo ')).toBe(true);
    for (const t of ['', 'dem', 'demos', 'Demo circle']) expect(demoLeaveAllowed(t)).toBe(false);
  });
});

describe('leaving demo mode', () => {
  test('a demo device is in a circle, so it still refuses to join another one', async () => {
    const o = await open();
    expect((await o.create(DEMO_CIRCLE_NAME, 'This device')).ok).toBe(true);
    const real = await open();
    await real.create('Real circle', 'A');
    const r = await o.join(pairingLink(real.circle!, 'https://x.test'), 'B');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.name).toBe('AlreadyInCircle');
  });

  test('typing the word removes the demo store and only it', async () => {
    const demo = await open();
    await demo.create(DEMO_CIRCLE_NAME, 'This device');
    for (let i = 0; i < 3; i++)
      await demo.replica.writeRecord('patient', newRecordKey(), { name: `P${i}`, age: 4 });
    // The real store sits beside it, with its own records and no link to the demo one.
    const real = await open();
    await real.create('Real circle', 'A');
    await real.replica.writeRecord('patient', newRecordKey(), { name: 'Real', age: 9 });

    const storage = memoryStorage();
    setDemoMode(storage, 'visits', true);
    expect(await demo.recordCount()).toBe(3);

    expect(await leaveDemo(demo, storage, 'visits', 'nope')).toBe(false);
    expect(await demo.recordCount()).toBe(3);
    expect(isDemoMode(storage, 'visits')).toBe(true);

    expect(await leaveDemo(demo, storage, 'visits', 'demo')).toBe(true);
    expect(demo.status).toBe('no-circle');
    expect(await demo.recordCount()).toBe(0);
    expect(isDemoMode(storage, 'visits')).toBe(false);
    expect(real.status).toBe('ready');
    expect(await real.recordCount()).toBe(1);
  });

  test('a store that is not the demo circle is not emptied', async () => {
    const real = await open();
    await real.create('Real circle', 'A');
    expect(await leaveDemo(real, memoryStorage(), 'visits', 'demo')).toBe(false);
    expect(real.status).toBe('ready');
  });
});

describe('words and the boot frame', () => {
  test('the welcome says what stays, what is shared, and what is not needed', () => {
    expect(WELCOME.lines).toHaveLength(3);
    expect(WELCOME.lines.join(' ')).toMatch(/stay on this device/);
    expect(WELCOME.lines.join(' ')).toMatch(/circle/);
    expect(WELCOME.lines.join(' ')).toMatch(/No account, no server/);
  });
  test('the warning counts records in plain words', () => {
    expect(LEAVE_DEMO.warn(0)).toContain('Nothing else');
    expect(LEAVE_DEMO.warn(2)).toContain('everything on this device');
    expect(LEAVE_DEMO.warn(1)).toContain('1 record in all');
    expect(LEAVE_DEMO.warn(5)).toContain('5 records in all');
  });
  test('the boot frame is removed once, and a page without one is fine', () => {
    let removed = 0;
    const doc = {
      getElementById: (id: string) =>
        id === BOOT_ID && removed === 0
          ? ({ remove: () => removed++ } as unknown as HTMLElement)
          : null
    };
    expect(removeBootFrame(doc)).toBe(true);
    expect(removeBootFrame(doc)).toBe(false);
    expect(removeBootFrame(undefined)).toBe(false);
  });
});

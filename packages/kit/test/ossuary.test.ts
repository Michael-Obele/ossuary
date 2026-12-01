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

registerRunes();
type Mod = typeof import('../src/ossuary.svelte');
let mod: Mod;
beforeAll(async () => {
  mod = await import('../src/ossuary.svelte');
});

const cols: Collections = defineCollections({
  patient: {
    fields: { name: v.string(), age: v.number() },
    required: ['name', 'age']
  }
});
const settle = () => Bun.sleep(10);

async function device(store = new MemoryStore(), now = () => 1_000_000) {
  const o = new mod.Ossuary();
  await o.init('test', cols, { store, now });
  return o;
}
async function pair() {
  const a = await device();
  await a.create('Clinic', 'Amina phone');
  const b = await device();
  const joined = await b.join(pairingLink(a.circle!, 'https://x.test'), 'Bayo phone');
  expect(joined.ok).toBe(true);
  return { a, b };
}

describe('Ossuary status and circle', () => {
  test('starts with no circle, create makes it ready and writes the _device record', async () => {
    const o = await device();
    expect(o.status).toBe('no-circle');
    expect((await o.create('Clinic', 'Amina phone')).ok).toBe(true);
    expect(o.status).toBe('ready');
    await settle();
    expect(o.devices).toEqual([{ id: o.deviceId, name: 'Amina phone', joinedAt: 1_000_000 }]);
  });

  test('join with a pairing link shares the circle; a second join is refused', async () => {
    const { a, b } = await pair();
    expect(b.status).toBe('ready');
    expect(b.circle?.name).toBe(a.circle?.name);
    const again = await b.join(pairingLink(a.circle!, 'https://x.test'), 'Other');
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error.name).toBe('AlreadyInCircle');
    const c = await b.create('New', 'Name');
    expect(c.ok).toBe(false);
  });

  test('bad link and bad names return typed errors', async () => {
    const o = await device();
    const bad = await o.join('not a link', 'Amina');
    expect(!bad.ok && bad.error.name).toBe('BadLink');
    const name = await o.create('x'.repeat(25), 'Amina');
    expect(!name.ok && name.error.name).toBe('BadName');
    expect(o.status).toBe('no-circle');
  });

  test('leave needs the exact circle name; then data is gone and the device id is new', async () => {
    const o = await device();
    await o.create('Clinic', 'Amina phone');
    const oldId = o.deviceId;
    expect(await o.leave('clinic')).toBe(false);
    expect(o.status).toBe('ready');
    expect(await o.leave('Clinic')).toBe(true);
    expect(o.status).toBe('no-circle');
    expect(o.circle).toBeNull();
    expect(o.deviceId).not.toBe(oldId);
    await settle();
    expect(o.devices).toEqual([]);
  });

  test('a restart with the same store comes back ready with the same circle', async () => {
    const store = new MemoryStore();
    const first = await device(store);
    await first.create('Clinic', 'Amina phone');
    const again = await device(store);
    expect(again.status).toBe('ready');
    expect(again.deviceId).toBe(first.deviceId);
    expect(again.circle?.name).toBe('Clinic');
    expect(again.deviceName).toBe('Amina phone');
  });
});

describe('Ossuary device rename', () => {
  test('renameDevice updates the _device record, the local name, and survives a restart', async () => {
    const store = new MemoryStore();
    const o = await device(store);
    await o.create('Clinic', 'Amina phone');
    await settle();
    const joinedBefore = o.devices[0].joinedAt;
    expect((await o.renameDevice('Nkechi phone')).ok).toBe(true);
    await settle();
    expect(o.deviceName).toBe('Nkechi phone');
    expect(o.devices).toEqual([{ id: o.deviceId, name: 'Nkechi phone', joinedAt: joinedBefore }]);
    const again = await device(store);
    expect(again.deviceName).toBe('Nkechi phone');
  });

  test('renameDevice refuses empty and over-long names, and changes nothing', async () => {
    const o = await device();
    await o.create('Clinic', 'Amina phone');
    expect((await o.renameDevice('')).ok).toBe(false);
    expect((await o.renameDevice('x'.repeat(25))).ok).toBe(false);
    expect(o.deviceName).toBe('Amina phone');
  });
});

describe('Ossuary live and sync', () => {
  test('live hides deleted and incomplete records and follows writes', async () => {
    const o = await device();
    await o.create('Clinic', 'Amina phone');
    const live = o.live('patient');
    const k1 = newRecordKey();
    const k2 = newRecordKey();
    const k3 = newRecordKey();
    await o.replica.writeRecord('patient', k1, { name: 'A', age: 1 });
    await o.replica.writeRecord('patient', k2, { name: 'B', age: 2 });
    await o.replica.write('patient', k3, 'name', 'half');
    await settle();
    expect(live.current.map((r) => r.key).sort()).toEqual([k1, k2].sort());
    await o.replica.remove('patient', k2);
    await settle();
    expect(live.current.map((r) => r.key)).toEqual([k1]);
    await o.replica.write('patient', k3, 'age', 3);
    await settle();
    expect(live.current.map((r) => r.key).sort()).toEqual([k1, k3].sort());
  });

  test('request, answer, receive moves records, marks changed keys and sync time', async () => {
    const { a, b } = await pair();
    const key = newRecordKey();
    await a.replica.writeRecord('patient', key, { name: 'Ngozi', age: 30 });
    const live = b.live('patient');

    const chunks = await a.answer(await b.buildRequest());
    expect(chunks.ok).toBe(true);
    if (!chunks.ok) return;
    expect(chunks.requester).toBe(b.deviceId);
    expect(chunks.chunks.length).toBeGreaterThan(0);

    let last;
    for (const c of chunks.chunks) {
      last = await b.receive(c);
      expect(last.ok).toBe(true);
    }
    expect(last?.ok && last.progress.complete).toBe(true);
    await settle();
    expect(live.current.map((r) => r.key)).toEqual([key]);
    expect(b.isChanged('patient', key)).toBe(true);
    expect(a.isChanged('patient', key)).toBe(false);
    b.clearChanged();
    expect(b.changed.length).toBe(0);

    await b.markSynced(5);
    expect(b.lastSyncAt).toBe(5);
    // A's device record reached B too.
    expect(b.devices.map((d) => d.name).sort()).toEqual(['Amina phone', 'Bayo phone']);
  });

  test('receiving the same chunk twice changes nothing; wrong kind and junk are typed errors', async () => {
    const { a, b } = await pair();
    await a.replica.writeRecord('patient', newRecordKey(), { name: 'N', age: 1 });
    const answer = await a.answer(await b.buildRequest());
    if (!answer.ok) throw new Error('answer failed');
    const first = await b.receive(answer.chunks[0]);
    const second = await b.receive(answer.chunks[0]);
    expect(first.ok && first.report.applied).toBeGreaterThan(0);
    expect(second.ok && second.report.applied).toBe(0);

    const wrong = await b.receive(await a.buildRequest());
    expect(!wrong.ok && wrong.error.name).toBe('UnexpectedPacket');
    const wrong2 = await a.answer(answer.chunks[0]);
    expect(!wrong2.ok && wrong2.error.name).toBe('UnexpectedPacket');
    const junk = await b.receive(new Uint8Array([1, 2, 3]));
    expect(junk.ok).toBe(false);
  });

  test('a packet from another circle is refused', async () => {
    const { a } = await pair();
    const other = await device();
    await other.create('Elsewhere', 'Chidi');
    const r = await a.answer(await other.buildRequest());
    expect(!r.ok && r.error.name).toBe('WrongCircle');
  });
});

describe('lastOpTimes', () => {
  test('gives the newest op time per device, empty before a circle', async () => {
    const o = await device();
    expect(await o.lastOpTimes()).toEqual({});
    await o.create('Clinic', 'Amina phone');
    expect(await o.lastOpTimes()).toEqual({ [o.deviceId]: 1_000_000 });
  });
});

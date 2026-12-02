import { beforeAll, describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import {
  MemoryStore,
  defineCollections,
  newRecordKey,
  pairingLink,
  type Collections
} from '@ossuary/core';
import { frameText, packFile, smsText } from '@ossuary/transport';
import { registerRunes } from './support/svelte-runes';

registerRunes();
type Own = typeof import('../src/ossuary.svelte');
type Sess = typeof import('../src/sync-session.svelte');
let own: Own;
let sess: Sess;
beforeAll(async () => {
  own = await import('../src/ossuary.svelte');
  sess = await import('../src/sync-session.svelte');
});

const cols: Collections = defineCollections({
  patient: { fields: { name: v.string(), age: v.number() }, required: ['name', 'age'] }
});

async function device(circleFrom?: InstanceType<Own['Ossuary']>, name = 'A') {
  const o = new own.Ossuary();
  await o.init('t', cols, { store: new MemoryStore(), now: () => 1_000_000 });
  if (circleFrom) await o.join(pairingLink(circleFrom.circle!, 'https://x.test'), name);
  else await o.create('Clinic', name);
  return o;
}

async function seed(o: InstanceType<Own['Ossuary']>, n: number) {
  for (let i = 0; i < n; i++) {
    await o.replica.writeRecord('patient', newRecordKey(), { name: `Patient ${i}`, age: 20 + i });
  }
}

/** Runs one exchange: `b` asks, `a` answers, parts go through `carry`. */
async function exchange(
  a: InstanceType<Own['Ossuary']>,
  b: InstanceType<Own['Ossuary']>,
  tab: 'camera' | 'file' | 'text'
) {
  const asker = new sess.SyncSession(b);
  const answerer = new sess.SyncSession(a);
  await asker.setTab(tab);
  await answerer.setTab(tab);
  await asker.ask();
  expect(asker.state).toBe('showingRequest');
  answerer.answer();
  expect(answerer.state).toBe('scanningRequest');
  await send(asker.chunks, answerer, tab);
  expect(answerer.state).toBe('showingResponse');
  asker.scanAnswer();
  await send(answerer.chunks, asker, tab);
  return { asker, answerer };
}

function send(chunks: Uint8Array[], to: InstanceType<Sess['SyncSession']>, tab: string) {
  if (tab === 'file') return to.readImported({ envelopes: [...chunks], problems: [] });
  if (tab === 'text') {
    const text = chunks.map(smsText).join('\n');
    return import('../src/sync-view').then((m) => to.readImported(m.importText(text)));
  }
  return (async () => {
    for (const c of chunks) await to.readFrame(frameText(c));
  })();
}

describe('SyncSession over each tab', () => {
  for (const tab of ['camera', 'file', 'text'] as const) {
    test(`${tab}: asker ends with the answerer's records`, async () => {
      const a = await device();
      await seed(a, 3);
      const b = await device(a, 'B');
      const { asker } = await exchange(a, b, tab);
      expect(asker.state).toBe('done');
      expect(asker.result?.applied).toBeGreaterThanOrEqual(3);
      expect(b.lastSyncAt).toBe(1_000_000);
      const live = b.live('patient');
      await live.refresh();
      expect(live.current).toHaveLength(3);
    });
  }

  test('camera: many parts fill the grid and a repeated part is not counted twice', async () => {
    const a = await device();
    await seed(a, 40);
    const b = await device(a, 'B');
    const asker = new sess.SyncSession(b);
    const answerer = new sess.SyncSession(a);
    await asker.setProfile('qr-small');
    await answerer.setProfile('qr-small');
    await asker.ask();
    answerer.answer();
    await send(asker.chunks, answerer, 'camera');
    expect(answerer.chunks.length).toBeGreaterThan(1);
    asker.scanAnswer();
    await asker.readFrame(frameText(answerer.chunks[0]));
    await asker.readFrame(frameText(answerer.chunks[0]));
    expect(asker.got.length).toBe(1);
    expect(asker.total).toBe(answerer.chunks.length);
    expect(asker.state).toBe('scanningResponse');
    for (const c of answerer.chunks) await asker.readFrame(frameText(c));
    expect(asker.state).toBe('done');
    const live = b.live('patient');
    await live.refresh();
    expect(live.current).toHaveLength(40);
  });

  test('changing the tab remakes the response at the new size', async () => {
    const a = await device();
    await seed(a, 40);
    const b = await device(a, 'B');
    const asker = new sess.SyncSession(b);
    const answerer = new sess.SyncSession(a);
    await asker.ask();
    answerer.answer();
    await send(asker.chunks, answerer, 'camera');
    const camera = answerer.chunks.length;
    await answerer.setTab('file');
    expect(answerer.chunks.length).toBe(1);
    await answerer.setTab('text');
    expect(answerer.chunks.length).toBeLessThan(camera); // SMS parts are bigger than QR parts
  });

  test('a stray picture is a notice, not a failure; state is kept', async () => {
    const a = await device();
    const s = new sess.SyncSession(a);
    s.answer();
    await s.readFrame('hello');
    expect(s.state).toBe('scanningRequest');
    expect(s.notice).toContain('not an Ossuary code');
  });

  test('a code from another circle fails in plain words and changes nothing', async () => {
    const a = await device();
    const other = new own.Ossuary();
    await other.init('t2', cols, { store: new MemoryStore(), now: () => 1_000_000 });
    await other.create('Elsewhere', 'Z');
    const stranger = new sess.SyncSession(other);
    await stranger.ask();
    const s = new sess.SyncSession(a);
    s.answer();
    await s.read(stranger.chunks);
    expect(s.state).toBe('failed');
    expect(s.failure).toContain('different circle');
    expect(s.failure).toContain('Nothing was changed');
    s.reset();
    expect(s.state).toBe('idle');
  });

  test('a request given where a response is wanted fails', async () => {
    const a = await device();
    const b = await device(a, 'B');
    const asker = new sess.SyncSession(b);
    await asker.ask();
    const second = new sess.SyncSession(a);
    await second.ask();
    asker.scanAnswer();
    await asker.read(second.chunks);
    expect(asker.state).toBe('failed');
  });

  test('bad file bytes are named and the screen keeps waiting', async () => {
    const a = await device();
    const s = new sess.SyncSession(a);
    s.answer();
    const { importFiles } = await import('../src/sync-view');
    await s.readImported(importFiles([{ name: 'x.ossuary', bytes: new Uint8Array(8) }]));
    expect(s.state).toBe('scanningRequest');
    expect(s.notice).toContain('x.ossuary');
    // sanity: packFile import path
    expect(packFile([]).length).toBe(5);
  });
});

describe('the match line state', () => {
  test('one direction is logged, the second one makes the claim, and a reload keeps the log', async () => {
    const { matchClaim } = await import('../src/sync-view');
    const a = await device();
    await seed(a, 2);
    const b = await device(a, 'B');
    // Direction 1: B gets from A.
    const first = await exchange(a, b, 'text');
    expect(first.asker.finished?.dir).toBe('get');
    expect(first.asker.log.get?.clean).toBe(true);
    await first.answerer.finish();
    expect(first.answerer.finished?.dir).toBe('send');
    expect(first.answerer.finished?.peer).toBe(b.deviceId);
    const claim = (o: typeof a, s: typeof first.asker) =>
      matchClaim({
        done: s.finished!.dir,
        clean: s.finished!.clean,
        log: s.log,
        now: s.finished!.at,
        devices: o.devices.length
      });
    expect(claim(b, first.asker)).toBe(false);

    // A fresh screen on B reads the log back from the store, as after a page reload.
    const reloaded = new sess.SyncSession(b);
    await reloaded.load();
    expect(reloaded.log.get?.clean).toBe(true);

    // Direction 2: A gets from B (B's own records are only its device record, but the pass counts).
    const second = await exchange(b, a, 'text');
    await second.answerer.finish();
    expect(second.asker.finished?.dir).toBe('get');
    expect(a.devices.length).toBe(2);
    expect(claim(a, second.asker)).toBe(true);
  });

  test('leaving the circle forgets the log', async () => {
    const a = await device();
    await a.noteExchange('get', true);
    expect((await a.exchangeLog()).get).toBeDefined();
    expect(await a.leave('Clinic')).toBe(true);
    expect(await a.exchangeLog()).toEqual({});
  });

  test('recordCount ignores the bookkeeping collections', async () => {
    const a = await device();
    expect(await a.recordCount()).toBe(0);
    await seed(a, 2);
    expect(await a.recordCount()).toBe(2);
  });
});

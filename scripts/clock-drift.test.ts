// Requirements 19.8 and 19.9: the 24 hour drift guard, as one-shot examples.
import { expect, test } from 'bun:test';
import { Clock, MemoryStore, Replica } from '../packages/core/src';

const HOUR = 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

async function makeReplica(dev: string, wall: number): Promise<Replica> {
  const clock = await Clock.create({ dev, now: () => wall });
  return new Replica({ store: new MemoryStore(), deviceId: dev, clock });
}

/** A sender whose clock is `ahead` ms in front of the receiver writes one field; the receiver applies it. */
async function send(ahead: number) {
  const sender = await makeReplica('aaaaaaaa', NOW + ahead);
  const receiver = await makeReplica('bbbbbbbb', NOW);
  await sender.write('patient', '0123456789ab', 'name', 'Ada');
  const report = await receiver.apply(await sender.opsSince({}));
  return { report, receiver };
}

test('changes from a replica 12 hours ahead are applied', async () => {
  const { report, receiver } = await send(12 * HOUR);
  expect(report.applied).toBe(1);
  expect(report.rejected['clock-drift']).toBe(0);
  expect(report.driftDevices).toEqual([]);
  expect(await receiver.digest()).not.toBe(await (await makeReplica('cccccccc', NOW)).digest());
});

test('changes from a replica exactly 24 hours ahead are applied', async () => {
  const { report } = await send(24 * HOUR);
  expect(report.applied).toBe(1);
  expect(report.rejected['clock-drift']).toBe(0);
  expect(report.driftDevices).toEqual([]);
});

for (const [label, ahead] of [
  ['just over 24 hours', 24 * HOUR + 1],
  ['3 days', 72 * HOUR]
] as const) {
  test(`changes from a replica ${label} ahead are rejected and name the sender`, async () => {
    const { report } = await send(ahead);
    expect(report.applied).toBe(0);
    expect(report.rejected['clock-drift']).toBe(1);
    expect(report.driftDevices).toEqual(['aaaaaaaa']);
  });
}

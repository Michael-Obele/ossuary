import { expect, test } from 'bun:test';
import { Garage, type Result } from '../src/state';
import { runChaos } from '../src/tools/chaos';
import { runCluster } from '../src/tools/cluster';
import { runSync } from '../src/tools/sync';

// Calls the handlers directly, no stdio: partition, edit both sides, duplicate, heal, assert converged.
test('standard scenario ends converged', async () => {
  const g = new Garage();
  const must = (r: Result) => {
    expect(r.message).toBeString();
    expect(r.ok).toBe(true);
    return r;
  };
  must(await runCluster(g, { action: 'create', replicas: 3, seed: 7, demo: 'visits' }));
  must(runChaos(g, { action: 'partition', a: [2], b: [0, 1] }));
  must(
    await runCluster(g, {
      action: 'write',
      replica: 0,
      collection: 'visit',
      key: '000000000001',
      field: 'note',
      value: 'left'
    })
  );
  must(
    await runCluster(g, {
      action: 'write',
      replica: 2,
      collection: 'visit',
      key: '000000000001',
      field: 'note',
      value: 'right'
    })
  );
  must(runChaos(g, { action: 'set', drop: 30, duplicate: 30 }));
  must(await runSync(g, { action: 'exchange', from: 0, to: 2 }));
  must(runChaos(g, { action: 'heal' }));
  const settle = must(await runSync(g, { action: 'settle' }));
  expect(settle.converged).toBe(true);
  const check = must(await runSync(g, { action: 'assert_converged' }));
  expect(check.converged).toBe(true);
  expect(check.differences).toEqual([]);
});

test('bad input gets a plain reason, not a throw', async () => {
  const g = new Garage();
  const none = await runSync(g, { action: 'settle' });
  expect(none).toMatchObject({
    ok: false,
    message: 'There is no cluster yet. Run cluster create first.'
  });

  await runCluster(g, { action: 'create', replicas: 3 });
  const bad = runChaos(g, { action: 'partition', a: [5], b: [0] });
  expect(bad).toEqual({
    ok: false,
    message: 'Replica 5 does not exist. There are 3 replicas, numbered 0 to 2.'
  });
  const wrongAction = await runCluster(g, { action: 'explode' });
  expect(wrongAction.ok).toBe(false);
  expect(wrongAction.message).toStartWith('action:');
});

test('assert_converged names the field that differs and both values', async () => {
  const g = new Garage();
  await runCluster(g, { action: 'create', replicas: 2, seed: 3 });
  await runCluster(g, {
    action: 'write',
    replica: 0,
    collection: 'visit',
    key: '000000000001',
    field: 'note',
    value: 'only here'
  });
  const r = await runSync(g, { action: 'assert_converged' });
  expect(r.converged).toBe(false);
  expect(r.differences).toEqual([
    {
      replicas: [0, 1],
      collection: 'visit',
      key: '000000000001',
      field: 'note',
      values: ['only here', undefined]
    }
  ]);
});

import * as v from 'valibot';
import {
  errorText,
  fail,
  Garage,
  issueText,
  NO_CLUSTER,
  ok,
  type Result,
  replicaError
} from '../state';
import type { SimCluster } from '@ossuary/core';

const index = v.pipe(v.number(), v.integer(), v.minValue(0));

export const syncSchema = v.object({
  action: v.picklist(
    ['exchange', 'settle', 'digest', 'assert_converged'],
    'action must be one of: exchange, settle, digest, assert_converged.'
  ),
  from: v.optional(index),
  to: v.optional(index),
  replica: v.optional(index),
  maxRounds: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50)))
});

/** How many entries `assert_converged` lists at most. */
const MAX_DIFFERENCES = 10;

/** Runs a sync action between replicas. Never throws. */
export async function runSync(garage: Garage, input: unknown): Promise<Result> {
  const parsed = v.safeParse(syncSchema, input);
  if (!parsed.success) return fail(issueText(parsed.issues));
  try {
    return await act(garage, parsed.output);
  } catch (e) {
    return fail(errorText(e));
  }
}

async function act(g: Garage, input: v.InferOutput<typeof syncSchema>): Promise<Result> {
  const c = g.cluster;
  if (!c) return fail(NO_CLUSTER);
  switch (input.action) {
    case 'exchange':
      return exchange(c, input.from, input.to);
    case 'settle': {
      const rounds = await c.settle(input.maxRounds ?? 50);
      const converged = await c.converged();
      return ok(
        converged
          ? `Settled in ${rounds} rounds. Every replica agrees.`
          : `Not settled after ${rounds} rounds.`,
        { rounds, converged }
      );
    }
    case 'digest':
      return digest(c, input.replica);
    case 'assert_converged':
      return assertConverged(c);
  }
}

async function exchange(c: SimCluster, from?: number, to?: number): Promise<Result> {
  if (from === undefined || to === undefined || from === to) {
    return fail('exchange needs two different replicas, from and to.');
  }
  for (const i of [from, to]) {
    const bad = replicaError(c, i);
    if (bad) return fail(bad);
  }
  const report = await c.exchange(from, to);
  return ok(`Replica ${from} sent to replica ${to}. Applied ${report.applied}.`, { ...report });
}

async function digest(c: SimCluster, replica?: number): Promise<Result> {
  if (replica !== undefined) {
    const bad = replicaError(c, replica);
    if (bad) return fail(bad);
  }
  const list = await digests(c, replica);
  return ok('Digests shortened to 8 hex characters.', { digests: list });
}

async function assertConverged(c: SimCluster): Promise<Result> {
  const list = await digests(c);
  const converged = await c.converged();
  const differences: {
    replicas: number[];
    collection: string;
    key: string;
    field: string;
    values: unknown[];
  }[] = [];
  // Compares every other replica with replica 0, field by field, until the cap is reached.
  for (let j = 1; j < c.size && differences.length < MAX_DIFFERENCES; j++) {
    const found = await c.fieldDiffs(0, j, MAX_DIFFERENCES - differences.length);
    for (const d of found) {
      differences.push({
        replicas: [0, j],
        collection: d.collection,
        key: d.key,
        field: d.field,
        values: [d.left, d.right]
      });
    }
  }
  return ok(converged ? 'Every replica holds the same data.' : 'Some replicas differ.', {
    converged,
    digests: list,
    differences
  });
}

async function digests(c: SimCluster, only?: number) {
  const idx = only === undefined ? Array.from({ length: c.size }, (_, i) => i) : [only];
  return Promise.all(
    idx.map(async (i) => ({
      replica: i,
      device: c.device(i),
      digest: (await c.digest(i)).slice(0, 8)
    }))
  );
}

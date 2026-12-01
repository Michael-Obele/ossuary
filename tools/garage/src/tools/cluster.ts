import { opId, SimCluster } from '@ossuary/core';
import * as v from 'valibot';
import {
  DEMO_COLLECTIONS,
  errorText,
  fail,
  Garage,
  issueText,
  NO_CLUSTER,
  ok,
  type Result,
  replicaError
} from '../state';

const index = v.pipe(v.number(), v.integer(), v.minValue(0));
const name = v.pipe(v.string(), v.minLength(1), v.maxLength(64));

export const clusterSchema = v.object({
  action: v.picklist(
    ['create', 'reset', 'status', 'write', 'remove'],
    'action must be one of: create, reset, status, write, remove.'
  ),
  replicas: v.optional(v.pipe(v.number(), v.integer(), v.minValue(2), v.maxValue(8))),
  seed: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2 ** 31 - 1))),
  demo: v.optional(v.picklist(['visits', 'tally', 'none'])),
  replica: v.optional(index),
  collection: v.optional(name),
  key: v.optional(name),
  field: v.optional(name),
  value: v.optional(v.unknown())
});

type ClusterInput = v.InferOutput<typeof clusterSchema>;

const DEMO = {
  visits: {
    collection: 'visit',
    rows: [
      { patient: 'Ngozi Eze', note: 'Blood pressure checked' },
      { patient: 'Musa Bello', note: 'Come back in two weeks' }
    ]
  },
  tally: {
    collection: 'sale',
    rows: [
      { item: 'Rice 50 kg', kobo: 4500000 },
      { item: 'Palm oil 25 L', kobo: 1250000 }
    ]
  }
} as const;

/** Runs a cluster action. Never throws: bad input and failures come back as `ok: false`. */
export async function runCluster(garage: Garage, input: unknown): Promise<Result> {
  const parsed = v.safeParse(clusterSchema, input);
  if (!parsed.success) return fail(issueText(parsed.issues));
  try {
    return await act(garage, parsed.output);
  } catch (e) {
    return fail(errorText(e));
  }
}

async function act(g: Garage, input: ClusterInput): Promise<Result> {
  switch (input.action) {
    case 'create':
      return create(g, input.replicas ?? 3, input.seed ?? 1, input.demo ?? 'none');
    case 'reset':
      g.reset();
      return ok('The cluster is cleared. Run cluster create to start again.');
    case 'status':
      return status(g);
    case 'write':
    case 'remove':
      return change(g, input);
  }
}

async function create(
  g: Garage,
  replicas: number,
  seed: number,
  demo: 'visits' | 'tally' | 'none'
): Promise<Result> {
  const cluster = await SimCluster.create({ replicas, seed, collections: DEMO_COLLECTIONS });
  g.reset();
  g.cluster = cluster;
  if (demo !== 'none') {
    const { collection, rows } = DEMO[demo];
    for (let i = 0; i < replicas; i++) {
      for (const [j, row] of rows.entries()) {
        for (const [f, value] of Object.entries(row)) {
          await cluster.write(i, collection, `${'0'.repeat(10)}${i}${j}`, f, value);
        }
      }
    }
  }
  return ok(`Created ${replicas} replicas with ${demo} demo data.`, {
    replicas,
    devices: devices(cluster)
  });
}

function status(g: Garage): Result {
  const c = g.cluster;
  if (!c) return ok('No cluster yet. Run cluster create.', { replicas: 0 });
  return ok(`${c.size} replicas are running.`, {
    replicas: c.size,
    devices: devices(c),
    stats: c.net.stats,
    inFlight: c.net.inFlight()
  });
}

async function change(g: Garage, input: ClusterInput): Promise<Result> {
  const c = g.cluster;
  if (!c) return fail(NO_CLUSTER);
  const { replica, collection, key, field } = input;
  if (replica === undefined || !collection || !key) {
    return fail(`${input.action} needs replica, collection and key.`);
  }
  const bad = replicaError(c, replica);
  if (bad) return fail(bad);
  if (input.action === 'remove') {
    const op = await c.remove(replica, collection, key);
    return ok(`Replica ${replica} removed ${collection} ${key}.`, { op: opId(op) });
  }
  if (!field || input.value === undefined) return fail('write needs field and value.');
  const op = await c.write(replica, collection, key, field, input.value);
  return ok(`Replica ${replica} wrote ${field} on ${collection} ${key}.`, { op: opId(op) });
}

function devices(c: SimCluster): string[] {
  return Array.from({ length: c.size }, (_, i) => c.device(i));
}

import { defineCollections, type SimChaos, SimCluster } from '@ossuary/core';
import * as v from 'valibot';

/** Every tool answers with this shape. `ok` says the request was handled; bad input gives `ok: false`. */
export type Result = { ok: boolean; message: string } & Record<string, unknown>;

export const ok = (message: string, data: Record<string, unknown> = {}): Result => ({
  ok: true,
  message,
  ...data
});

export const fail = (message: string): Result => ({ ok: false, message });

/** One in-memory cluster per server process, plus the chaos and cuts set on it. */
export class Garage {
  cluster: SimCluster | undefined;
  chaos: SimChaos = { drop: 0, duplicate: 0, reorder: 0 };
  cuts: { a: number[]; b: number[] }[] = [];

  reset(): void {
    this.cluster = undefined;
    this.chaos = { drop: 0, duplicate: 0, reorder: 0 };
    this.cuts = [];
  }
}

/** Small hand-written fixtures for the demo data. Field names match the apps' record shapes. */
export const DEMO_COLLECTIONS = defineCollections({
  visit: { fields: { patient: v.string(), note: v.string() } },
  sale: { fields: { item: v.string(), kobo: v.pipe(v.number(), v.integer(), v.minValue(0)) } }
});

/** Plain words for a Valibot failure: the field path, then the message. */
export function issueText(issues: readonly v.BaseIssue<unknown>[]): string {
  const issue = issues[0];
  const path = issue.path?.map((p) => String(p.key)).join('.');
  return path ? `${path}: ${issue.message}` : issue.message;
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Returns the replica problem in plain words, or undefined when the number is in range. */
export function replicaError(c: SimCluster, i: number): string | undefined {
  if (i < c.size) return undefined;
  return `Replica ${i} does not exist. There are ${c.size} replicas, numbered 0 to ${c.size - 1}.`;
}

export const NO_CLUSTER = 'There is no cluster yet. Run cluster create first.';

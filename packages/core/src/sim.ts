import type { Circle } from './envelope';
import { Clock } from './hlc';
import type { Op } from './ops';
import { makeRequest, makeResponse, readPacket } from './packets';
import { Replica, type RecordView } from './replica';
import type { Collections } from './schema';
import { MemoryStore } from './store';
import { BUDGET_QR } from './wire';

/** Mulberry32. The same seed always gives the same numbers, so a run can be replayed. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Each value is a percentage from 0 to 100, applied to every chunk sent. */
export interface SimChaos {
  drop: number;
  duplicate: number;
  reorder: number;
}

export interface SimStats {
  sent: number;
  dropped: number;
  duplicated: number;
  /** Chunks that were put ahead of at least one chunk already queued. */
  reordered: number;
  delivered: number;
}

const isPercent = (n: unknown): boolean => typeof n === 'number' && n >= 0 && n <= 100;

const linkKey = (from: string, to: string): string => `${from}>${to}`;

/** In-memory links between named devices. Nothing here throws on the content of a chunk. */
export class SimNetwork {
  private readonly rand: () => number;
  private chaos: SimChaos = { drop: 0, duplicate: 0, reorder: 0 };
  private readonly queues = new Map<string, Uint8Array[]>();
  private cuts: [Set<string>, Set<string>][] = [];
  private counts: SimStats = { sent: 0, dropped: 0, duplicated: 0, reordered: 0, delivered: 0 };

  constructor(seed: number) {
    this.rand = seededRandom(seed);
  }

  /** Throws RangeError: the caller set a value outside 0 to 100. */
  setChaos(chaos: SimChaos): void {
    if (!isPercent(chaos.drop) || !isPercent(chaos.duplicate) || !isPercent(chaos.reorder)) {
      throw new RangeError('Drop, duplicate and reorder must be from 0 to 100.');
    }
    this.chaos = { ...chaos };
  }

  get stats(): SimStats {
    return { ...this.counts };
  }

  /** Chunks queued and not yet received. */
  inFlight(): number {
    let n = 0;
    for (const q of this.queues.values()) n += q.length;
    return n;
  }

  /** Blocks traffic between the two groups in both directions until `heal`. */
  partition(a: string[], b: string[]): void {
    this.cuts.push([new Set(a), new Set(b)]);
  }

  heal(): void {
    this.cuts = [];
  }

  send(from: string, to: string, bytes: Uint8Array): void {
    this.counts.sent++;
    if (this.roll(this.chaos.drop)) {
      this.counts.dropped++;
      return;
    }
    this.enqueue(from, to, bytes);
    if (this.roll(this.chaos.duplicate)) {
      this.counts.duplicated++;
      this.enqueue(from, to, bytes);
    }
  }

  /** Every chunk that has arrived from one device to another. A cut link returns none and keeps them. */
  receive(from: string, to: string): Uint8Array[] {
    if (this.isCut(from, to)) return [];
    const key = linkKey(from, to);
    const q = this.queues.get(key) ?? [];
    this.queues.delete(key);
    this.counts.delivered += q.length;
    return q;
  }

  private enqueue(from: string, to: string, bytes: Uint8Array): void {
    const key = linkKey(from, to);
    const q = this.queues.get(key) ?? [];
    this.queues.set(key, q);
    const at = this.roll(this.chaos.reorder) ? Math.floor(this.rand() * (q.length + 1)) : q.length;
    if (at < q.length) this.counts.reordered++;
    q.splice(at, 0, bytes);
  }

  private roll(percent: number): boolean {
    return this.rand() * 100 < percent;
  }

  private isCut(from: string, to: string): boolean {
    return this.cuts.some(([a, b]) => (a.has(from) && b.has(to)) || (b.has(from) && a.has(to)));
  }
}

export interface SimClusterOptions {
  /** 2 to 8 devices. */
  replicas: number;
  /** Seeds the network, the circle key and every drop, duplicate and reorder choice. */
  seed: number;
  collections?: Collections;
}

/** Live field values of one collection, keyed by record and field name. */
function fieldValues(
  records: RecordView[]
): Map<string, { key: string; field: string; value: unknown }> {
  const out = new Map<string, { key: string; field: string; value: unknown }>();
  for (const r of records) {
    for (const [field, value] of Object.entries(r.fields)) {
      out.set(JSON.stringify([r.key, field]), { key: r.key, field, value });
    }
  }
  return out;
}

/** One field where two replicas hold different values. A missing value is `undefined`. */
export interface FieldDiff {
  collection: string;
  key: string;
  field: string;
  left: unknown;
  right: unknown;
}

export interface ExchangeReport {
  /** Ops that were new to the receiving device. */
  applied: number;
  /** Ops it already held. */
  duplicate: number;
}

/**
 * A few replicas on MemoryStore that trade real sealed packets over a SimNetwork.
 * The clock is shared and moves only on local writes, so a seed replays exactly.
 */
export class SimCluster {
  private readonly circle: Circle;
  private readonly clock: { now: number };
  private readonly devices: string[];
  private readonly replicas: Replica[];
  /** Collections a write or remove has named. Field reads only cover these. */
  private readonly collectionNames = new Set<string>();

  readonly net: SimNetwork;

  private constructor(
    net: SimNetwork,
    circle: Circle,
    clock: { now: number },
    devices: string[],
    replicas: Replica[]
  ) {
    this.net = net;
    this.circle = circle;
    this.clock = clock;
    this.devices = devices;
    this.replicas = replicas;
  }

  static async create(opts: SimClusterOptions): Promise<SimCluster> {
    const n = opts.replicas;
    if (!Number.isInteger(n) || n < 2 || n > 8) {
      throw new RangeError('A simulated cluster has 2 to 8 replicas.');
    }
    const rand = seededRandom(opts.seed + 1);
    const bytes = (len: number): Uint8Array =>
      Uint8Array.from({ length: len }, () => Math.floor(rand() * 256));
    const devices = Array.from({ length: n }, (_, i) => (i + 1).toString(16).padStart(8, '0'));
    const circle: Circle = { id: bytes(8), key: bytes(32), name: 'sim', creator: devices[0] };
    const clock = { now: 1_000_000 };

    const replicas: Replica[] = [];
    for (const dev of devices) {
      const replicaClock = await Clock.create({ dev, now: () => clock.now });
      replicas.push(
        new Replica({
          store: new MemoryStore(),
          deviceId: dev,
          clock: replicaClock,
          collections: opts.collections
        })
      );
    }
    return new SimCluster(new SimNetwork(opts.seed), circle, clock, devices, replicas);
  }

  get size(): number {
    return this.replicas.length;
  }

  /** The network name of replica `i`. */
  device(i: number): string {
    this.at(i);
    return this.devices[i];
  }

  write(i: number, c: string, k: string, f: string, v: unknown): Promise<Op> {
    this.clock.now += 1;
    this.collectionNames.add(c);
    return this.at(i).write(c, k, f, v);
  }

  remove(i: number, c: string, k: string): Promise<Op> {
    this.clock.now += 1;
    this.collectionNames.add(c);
    return this.at(i).remove(c, k);
  }

  /** Live records of one collection as replica `i` holds them now. Read-only. */
  records(i: number, c: string): Promise<RecordView[]> {
    return this.at(i).records(c);
  }

  /**
   * Fields where replicas `a` and `b` hold different values, up to `limit`. Read-only.
   * Only collections that a write has named are read, so the cluster never guesses names.
   */
  async fieldDiffs(a: number, b: number, limit: number): Promise<FieldDiff[]> {
    const out: FieldDiff[] = [];
    for (const collection of this.collectionNames) {
      const left = fieldValues(await this.records(a, collection));
      const right = fieldValues(await this.records(b, collection));
      for (const id of new Set([...left.keys(), ...right.keys()])) {
        const lv = left.get(id);
        const rv = right.get(id);
        if (JSON.stringify(lv?.value) === JSON.stringify(rv?.value)) continue;
        const hit = lv ?? rv;
        if (!hit) continue;
        out.push({ collection, key: hit.key, field: hit.field, left: lv?.value, right: rv?.value });
        if (out.length >= limit) return out;
      }
    }
    return out;
  }

  digest(i: number): Promise<string> {
    return this.at(i).digest();
  }

  /** True when every replica has the same digest. */
  async converged(): Promise<boolean> {
    const digests = await Promise.all(this.replicas.map((r) => r.digest()));
    return digests.every((d) => d === digests[0]);
  }

  /**
   * One request from `from` to `to`, the answer back, and both sides applied.
   * Chunks the network holds are handled too, so a late packet can finish an earlier exchange.
   */
  async exchange(from: number, to: number): Promise<ExchangeReport> {
    const a = this.at(from);
    const b = this.at(to);
    if (from === to) throw new RangeError('A device cannot exchange with itself.');
    const fromDev = this.devices[from];
    const toDev = this.devices[to];

    this.net.send(fromDev, toDev, await makeRequest(a, this.circle, this.clock.now));
    for (const bytes of this.net.receive(fromDev, toDev)) {
      const p = await readPacket(this.circle, bytes);
      if (!p.ok || p.kind !== 'request') continue;
      for (const chunk of await makeResponse(b, this.circle, p, BUDGET_QR)) {
        this.net.send(toDev, fromDev, chunk);
      }
    }

    const report: ExchangeReport = { applied: 0, duplicate: 0 };
    for (const bytes of this.net.receive(toDev, fromDev)) {
      const p = await readPacket(this.circle, bytes);
      if (!p.ok || p.kind !== 'response') continue;
      const r = await a.apply(p.ops);
      report.applied += r.applied;
      report.duplicate += r.duplicate;
    }
    return report;
  }

  /**
   * Exchanges between every ordered pair until a round applies nothing and all replicas agree.
   * Returns the rounds used. At the limit it returns the limit; check `converged()` after.
   */
  async settle(maxRounds = 50): Promise<number> {
    for (let round = 1; round <= maxRounds; round++) {
      let applied = 0;
      for (let from = 0; from < this.size; from++) {
        for (let to = 0; to < this.size; to++) {
          if (from !== to) applied += (await this.exchange(from, to)).applied;
        }
      }
      if (applied === 0 && (await this.converged())) return round;
    }
    return maxRounds;
  }

  private at(i: number): Replica {
    const r = this.replicas[i];
    if (!Number.isInteger(i) || !r) {
      throw new RangeError(`Replica ${String(i)} does not exist.`);
    }
    return r;
  }
}

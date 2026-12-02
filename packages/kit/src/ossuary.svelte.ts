import * as v from 'valibot';
import {
  BUDGET_QR,
  Clock,
  Replica,
  createCircle,
  defineCollections,
  maxBytes,
  newDeviceId,
  parsePairingLink,
  PAIRING_NAME_MAX_BYTES,
  makeRequest,
  makeResponse,
  readPacket,
  type ApplyReport,
  type Circle,
  type Collections,
  type EnvelopeError,
  type FieldEntry,
  type FieldRow,
  type LinkError,
  type Op,
  type RecordView,
  type StoragePort
} from '@ossuary/core';
import { ChunkTracker, type SyncProgress } from '@ossuary/transport';
import { IdbStore } from './idb-store';
import type { Direction, ExchangeLog } from './sync-view';

export type OssuaryStatus = 'loading' | 'no-circle' | 'ready';

/** Join or create was refused because this device already belongs to a circle. */
export class AlreadyInCircle extends Error {
  readonly code = 'AlreadyInCircle';
  constructor() {
    super('This device is already in a circle. Leave it first.');
    this.name = 'AlreadyInCircle';
  }
}
/** A device or circle name that is empty or too long (UTF-8 bytes). */
export class BadName extends Error {
  readonly code = 'BadName';
  constructor() {
    super(`Names must be 1 to ${PAIRING_NAME_MAX_BYTES} bytes.`);
    this.name = 'BadName';
  }
}
/** A packet of the other kind arrived (a request where a response was expected, or the reverse). */
export class UnexpectedPacket extends Error {
  readonly code = 'UnexpectedPacket';
  constructor() {
    super('This is not the kind of code this step needs.');
    this.name = 'UnexpectedPacket';
  }
}

export type JoinError = AlreadyInCircle | BadName | LinkError;
export type CreateError = AlreadyInCircle | BadName;
export type PacketError = EnvelopeError | UnexpectedPacket | Error;

export interface DeviceInfo {
  id: string;
  name: string;
  joinedAt: number;
}
export type AnswerResult =
  | { ok: true; chunks: Uint8Array[]; requester: string; sentAt: number }
  | { ok: false; error: PacketError };
export type ReceiveResult =
  | { ok: true; report: ApplyReport; progress: SyncProgress; dropped: number; index: number }
  | { ok: false; error: PacketError };

/** Record key of a device's own `_device` record: the 8 hex id padded to the 12-character key length. */
export const deviceRecordKey = (deviceId: string): string => `${deviceId}0000`;

const deviceCollection = {
  _device: {
    fields: { name: v.pipe(v.string(), v.minLength(1), maxBytes(24)), joinedAt: v.number() },
    required: ['name', 'joinedAt']
  }
} as const;

const META = {
  deviceId: 'ossuary.deviceId',
  deviceName: 'ossuary.deviceName',
  circle: 'ossuary.circle',
  lastSyncAt: 'ossuary.lastSyncAt',
  clock: 'ossuary.clock',
  // Which direction of a sync finished last, so "same records" survives a reload.
  exchange: 'ossuary.exchange'
} as const;

const nameOk = (s: string): boolean => {
  const n = new TextEncoder().encode(s).length;
  return n >= 1 && n <= PAIRING_NAME_MAX_BYTES;
};

/** Reactive list of live records of one collection. */
export class LiveRecords {
  /** Complete, undeleted records, sorted by key. */
  current = $state.raw<RecordView[]>([]);
  #load: () => Promise<RecordView[]>;
  #ticket = 0;

  constructor(load: () => Promise<RecordView[]>) {
    this.#load = load;
  }

  async refresh(): Promise<void> {
    const ticket = ++this.#ticket;
    const next = await this.#load();
    // A newer refresh already started; its answer is fresher.
    if (ticket === this.#ticket) this.current = next;
  }
}

/** Passes everything through and tells the Ossuary when materialised data changed. */
class WatchedStore implements StoragePort {
  constructor(
    private readonly inner: StoragePort,
    private readonly onField: (c: string, k: string) => void,
    private readonly onClear: () => void
  ) {}
  addOp(op: Op): Promise<boolean> {
    return this.inner.addOp(op);
  }
  getOp(dev: string, seq: number): Promise<Op | undefined> {
    return this.inner.getOp(dev, seq);
  }
  opsForDevice(dev: string, fromSeq: number): Promise<Op[]> {
    return this.inner.opsForDevice(dev, fromSeq);
  }
  devices(): Promise<string[]> {
    return this.inner.devices();
  }
  getField(c: string, k: string, f: string): Promise<FieldEntry | undefined> {
    return this.inner.getField(c, k, f);
  }
  async putField(c: string, k: string, f: string, entry: FieldEntry): Promise<void> {
    await this.inner.putField(c, k, f, entry);
    this.onField(c, k);
  }
  fieldsOf(c: string): Promise<FieldRow[]> {
    return this.inner.fieldsOf(c);
  }
  getMeta(key: string): Promise<unknown> {
    return this.inner.getMeta(key);
  }
  putMeta(key: string, value: unknown): Promise<void> {
    return this.inner.putMeta(key, value);
  }
  async clearAll(): Promise<void> {
    await this.inner.clearAll();
    this.onClear();
  }
}

export interface InitOptions {
  /** Defaults to an IndexedDB store named `dbName`. Tests pass a MemoryStore. */
  store?: StoragePort;
  now?: () => number;
}

export class Ossuary {
  status = $state<OssuaryStatus>('loading');
  circle = $state.raw<Circle | null>(null);
  deviceId = $state('');
  deviceName = $state('');
  lastSyncAt = $state<number | null>(null);
  /** `collection/key` of records a remote apply changed since `clearChanged()`. */
  changed = $state.raw<readonly string[]>([]);

  #raw!: StoragePort;
  #store!: StoragePort;
  #collections!: Collections;
  #now: () => number = Date.now;
  // Plain field on purpose: the UI only sees what is in the runes state above.
  #replica: Replica | null = null;
  #lives: LiveRecords[] = [];
  #devices = new LiveRecords(() => Promise.resolve([]));
  #tracker = new ChunkTracker();
  #remote = false;
  #pending: string[] = [];
  #scheduled = false;

  /** Everyone in the circle, oldest first. */
  get devices(): DeviceInfo[] {
    return this.#devices.current
      .map((r) => ({
        id: r.key.slice(0, 8),
        name: String(r.fields.name),
        joinedAt: Number(r.fields.joinedAt)
      }))
      .sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  }

  /** The clock the screens use, so tests and the sync log agree on what time it is. */
  now(): number {
    return this.#now();
  }

  /** The replica, for app code that writes records. Throws before the store is ready. */
  get replica(): Replica {
    if (!this.#replica) throw new Error('Not in a circle yet.');
    return this.#replica;
  }

  async init(dbName: string, collections: Collections, opts: InitOptions = {}): Promise<void> {
    this.status = 'loading';
    this.#now = opts.now ?? Date.now;
    this.#raw = opts.store ?? new IdbStore(dbName);
    this.#collections = Object.freeze({ ...collections, ...defineCollections(deviceCollection) });
    this.#store = new WatchedStore(
      this.#raw,
      (c, k) => this.#fieldChanged(c, k),
      () => void this.#refreshAll()
    );
    this.#devices = this.#track('_device');
    let id = await this.#raw.getMeta(META.deviceId);
    if (typeof id !== 'string') {
      id = newDeviceId();
      await this.#raw.putMeta(META.deviceId, id);
    }
    this.deviceId = id as string;
    const circle = (await this.#raw.getMeta(META.circle)) as Circle | undefined;
    const name = await this.#raw.getMeta(META.deviceName);
    const last = await this.#raw.getMeta(META.lastSyncAt);
    this.lastSyncAt = typeof last === 'number' ? last : null;
    if (circle) {
      this.circle = circle;
      this.deviceName = typeof name === 'string' ? name : '';
      await this.#openReplica();
      this.status = 'ready';
    } else {
      this.status = 'no-circle';
    }
  }

  async create(
    circleName: string,
    deviceName: string
  ): Promise<{ ok: true } | { ok: false; error: CreateError }> {
    if (this.status === 'ready') return { ok: false, error: new AlreadyInCircle() };
    if (!nameOk(circleName) || !nameOk(deviceName)) return { ok: false, error: new BadName() };
    return this.#enter(createCircle(circleName, this.deviceId), deviceName);
  }

  async join(
    link: string,
    deviceName: string
  ): Promise<{ ok: true } | { ok: false; error: JoinError }> {
    if (this.status === 'ready') return { ok: false, error: new AlreadyInCircle() };
    if (!nameOk(deviceName)) return { ok: false, error: new BadName() };
    const parsed = parsePairingLink(link);
    if (!parsed.ok) return parsed;
    return this.#enter(parsed.circle, deviceName);
  }

  /** Clears every local record when `typedName` is exactly the circle's name; otherwise does nothing. */
  async leave(typedName: string): Promise<boolean> {
    if (this.status !== 'ready' || !this.circle || typedName !== this.circle.name) return false;
    await this.#raw.clearAll();
    // New id: the old one's seq numbers must not restart under the same device id.
    const id = newDeviceId();
    await this.#raw.putMeta(META.deviceId, id);
    this.deviceId = id;
    this.deviceName = '';
    this.circle = null;
    this.lastSyncAt = null;
    this.changed = [];
    this.#replica = null;
    this.#tracker = new ChunkTracker();
    this.status = 'no-circle';
    await this.#refreshAll();
    return true;
  }

  /** Renames this device: its `_device` record (seen by others) and the name kept on this device. */
  async renameDevice(deviceName: string): Promise<{ ok: true } | { ok: false; error: BadName }> {
    if (this.status !== 'ready') return { ok: false, error: new BadName() };
    if (!nameOk(deviceName)) return { ok: false, error: new BadName() };
    const key = deviceRecordKey(this.deviceId);
    const mine = this.#devices.current.find((r) => r.key === key);
    const joinedAt = mine ? Number(mine.fields.joinedAt) : this.#now();
    await this.#replica!.writeRecord('_device', key, { name: deviceName, joinedAt });
    await this.#raw.putMeta(META.deviceName, deviceName);
    this.deviceName = deviceName;
    await this.#refreshAll();
    return { ok: true };
  }

  /**
   * Complete, undeleted records of one collection. A record is complete when it has every
   * `required` field of its definition. Updates after any applied op.
   */
  live(collection: string): LiveRecords {
    return this.#track(collection);
  }

  /** A sealed request: who this device is and what it holds. */
  async buildRequest(): Promise<Uint8Array> {
    return makeRequest(this.replica, this.#circle(), this.#now());
  }

  /** Reads a request and returns the sealed chunks the asker lacks. Never throws on bad bytes. */
  async answer(bytes: Uint8Array, budget: number = BUDGET_QR): Promise<AnswerResult> {
    const p = await readPacket(this.#circle(), bytes);
    if (!p.ok) return p;
    if (p.kind !== 'request') return { ok: false, error: new UnexpectedPacket() };
    const chunks = await makeResponse(this.replica, this.#circle(), p, budget);
    return { ok: true, chunks, requester: p.sender, sentAt: p.sentAt };
  }

  /** Reads one response chunk and applies it. Safe to call again with the same chunk. */
  async receive(bytes: Uint8Array): Promise<ReceiveResult> {
    const p = await readPacket(this.#circle(), bytes);
    if (!p.ok) return p;
    if (p.kind !== 'response') return { ok: false, error: new UnexpectedPacket() };
    const progress = this.#tracker.add(p.bundleId, p.index, p.total);
    this.#remote = true;
    try {
      const report = await this.replica.apply(p.ops);
      return { ok: true, report, progress, dropped: p.dropped, index: p.index };
    } finally {
      this.#remote = false;
    }
  }

  async markSynced(at: number = this.#now()): Promise<void> {
    this.lastSyncAt = at;
    this.#tracker = new ChunkTracker();
    await this.#raw.putMeta(META.lastSyncAt, at);
  }

  /** Wall time of the newest op stored from each device, by device id. Devices with no ops are left out. */
  async lastOpTimes(): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    if (!this.#replica) return out;
    for (const [dev, seq] of Object.entries(await this.#replica.versionVector())) {
      const op = await this.#raw.getOp(dev, seq);
      if (op) out[dev] = op.wall;
    }
    return out;
  }

  /** How many of the person's own records this device holds. Bookkeeping collections do not count. */
  async recordCount(): Promise<number> {
    if (!this.#replica) return 0;
    let n = 0;
    for (const name of Object.keys(this.#collections)) {
      if (name.startsWith('_')) continue;
      n += (await this.#replica.records(name)).length;
    }
    return n;
  }

  /** The last finished direction of each kind. Kept in the store, so a reload does not lose it. */
  async exchangeLog(): Promise<ExchangeLog> {
    const v = (await this.#raw.getMeta(META.exchange)) as ExchangeLog | undefined;
    return v && typeof v === 'object' ? v : {};
  }

  /** Remembers that a direction finished, and returns the updated log. */
  async noteExchange(
    dir: Direction,
    clean: boolean,
    at: number = this.#now()
  ): Promise<ExchangeLog> {
    const next: ExchangeLog = { ...(await this.exchangeLog()), [dir]: { at, clean } };
    await this.#raw.putMeta(META.exchange, next);
    return next;
  }

  clearChanged(): void {
    this.changed = [];
  }

  isChanged(collection: string, key: string): boolean {
    return this.changed.includes(`${collection}/${key}`);
  }

  // --- internals ---------------------------------------------------------

  #circle(): Circle {
    if (!this.circle) throw new Error('Not in a circle yet.');
    return this.circle;
  }

  async #enter(circle: Circle, deviceName: string): Promise<{ ok: true }> {
    await this.#raw.putMeta(META.circle, circle);
    await this.#raw.putMeta(META.deviceName, deviceName);
    this.circle = circle;
    this.deviceName = deviceName;
    await this.#openReplica();
    // The `_device` record is how the other devices learn this one's name.
    await this.#replica!.writeRecord('_device', deviceRecordKey(this.deviceId), {
      name: deviceName,
      joinedAt: this.#now()
    });
    this.status = 'ready';
    await this.#refreshAll();
    return { ok: true };
  }

  async #openReplica(): Promise<void> {
    const clock = await Clock.create({
      dev: this.deviceId,
      now: this.#now,
      load: async () => ((await this.#raw.getMeta(META.clock)) as never) ?? null,
      save: (state) => this.#raw.putMeta(META.clock, state)
    });
    this.#replica = new Replica({
      store: this.#store,
      deviceId: this.deviceId,
      clock,
      collections: this.#collections
    });
    this.#tracker = new ChunkTracker();
    await this.#refreshAll();
  }

  #track(collection: string): LiveRecords {
    const live = new LiveRecords(async () => {
      if (!this.#replica) return [];
      const required = this.#collections?.[collection]?.required ?? [];
      return (await this.#replica.records(collection)).filter((r) =>
        required.every((f) => Object.hasOwn(r.fields, f))
      );
    });
    this.#lives.push(live);
    void live.refresh();
    return live;
  }

  #fieldChanged(c: string, k: string): void {
    if (this.#remote && !this.#pending.includes(`${c}/${k}`)) this.#pending.push(`${c}/${k}`);
    this.#schedule();
  }

  /** One refresh per burst of writes. */
  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      if (this.#pending.length > 0) {
        this.changed = [...this.changed, ...this.#pending.filter((x) => !this.changed.includes(x))];
        this.#pending = [];
      }
      void this.#refreshAll();
    });
  }

  async #refreshAll(): Promise<void> {
    await Promise.all([...this.#lives].map((l) => l.refresh()));
  }
}

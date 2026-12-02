import type { ApplyReport } from '@ossuary/core';
import type { ProfileName } from '@ossuary/transport';
import type { Ossuary, PacketError } from './ossuary.svelte';
import {
  addReports,
  budgetFor,
  emptyReport,
  importFrame,
  nextState,
  reportIsClean,
  type Direction,
  type ExchangeLog,
  type Imported,
  type SyncEvent,
  type SyncState,
  type Tab
} from './sync-view';
import { failureText } from './messages';

/** The state machine behind SyncScreen. The components only draw it. */
export class SyncSession {
  state = $state<SyncState>('idle');
  tab = $state<Tab>('camera');
  profile = $state<ProfileName>('qr');
  fps = $state<number | undefined>();
  /** What this device is showing or offering: the request, or the response chunks. */
  chunks = $state.raw<Uint8Array[]>([]);
  /** Parts of the response that have arrived, 0-based. */
  got = $state.raw<readonly number[]>([]);
  total = $state(0);
  /** A problem that leaves the exchange running, such as a stray picture. */
  notice = $state('');
  /** Why the exchange stopped. */
  failure = $state('');
  /** Set when this device received a response. */
  result = $state.raw<ApplyReport | null>(null);
  /** The direction that just finished on this device, and when. */
  finished = $state.raw<{ dir: Direction; at: number; clean: boolean; peer?: string } | null>(null);
  /** The newest finished direction of each kind, as kept in the store. */
  log = $state.raw<ExchangeLog>({});

  #o: Ossuary;
  #request: Uint8Array | null = null;
  #peer: string | undefined;
  #bundle = '';
  #reports: Record<number, ApplyReport> = {};
  // Camera frames arrive faster than the store answers; one at a time keeps the order.
  #queue: Promise<void> = Promise.resolve();

  constructor(ossuary: Ossuary) {
    this.#o = ossuary;
  }

  #move(e: SyncEvent): void {
    this.state = nextState(this.state, e);
  }

  async ask(): Promise<void> {
    if (this.state !== 'idle' && this.state !== 'done') return;
    this.#clear();
    this.#move('ask');
    this.chunks = [await this.#o.buildRequest()];
  }

  answer(): void {
    if (this.state !== 'idle' && this.state !== 'done') return;
    this.#clear();
    this.#move('answer');
  }

  scanAnswer(): void {
    this.notice = '';
    this.#move('scan-answer');
  }

  /** The answering device is finished once the other one has all the parts. */
  async finish(): Promise<void> {
    if (this.state !== 'showingResponse') return;
    // Nothing comes back to a sending device, so it cannot know the other side's problems.
    this.finished = { dir: 'send', at: this.#o.now(), clean: true, peer: this.#peer };
    await this.#note('send', true).catch(() => {});
    this.#move('complete');
  }

  /** Loads what the store remembers, so the first button and the match line are right. */
  async load(): Promise<void> {
    this.log = await this.#o.exchangeLog();
  }

  async #note(dir: Direction, clean: boolean): Promise<void> {
    this.log = await this.#o.noteExchange(dir, clean);
  }

  reset(): void {
    this.#clear();
    this.state = 'idle';
  }

  async setTab(tab: Tab): Promise<void> {
    this.tab = tab;
    await this.#rebuild();
  }

  async setProfile(profile: ProfileName): Promise<void> {
    this.profile = profile;
    await this.#rebuild();
  }

  /** One text from the camera, the paste box or a picture. */
  readFrame(text: string): Promise<void> {
    const bytes = importFrame(text);
    if (!bytes) {
      this.notice = 'That is not an Ossuary code. Keep looking, or try another one.';
      return Promise.resolve();
    }
    return this.read([bytes]);
  }

  /** Parts that came from files or pasted text. */
  readImported(i: Imported): Promise<void> {
    this.notice = i.problems.join(' ');
    return i.envelopes.length > 0 ? this.read(i.envelopes) : Promise.resolve();
  }

  read(envelopes: Uint8Array[]): Promise<void> {
    this.#queue = this.#queue.then(() => this.#readAll(envelopes)).catch(() => this.#fail());
    return this.#queue;
  }

  async #readAll(envelopes: Uint8Array[]): Promise<void> {
    for (const bytes of envelopes) {
      if (this.state === 'scanningRequest') {
        const r = await this.#o.answer(bytes, budgetFor(this.tab, this.profile));
        if (!r.ok) return this.#fail(r.error);
        this.#request = bytes;
        this.#peer = r.requester;
        this.chunks = r.chunks;
        this.notice = '';
        this.#move('got-request');
        return;
      }
      if (this.state === 'scanningResponse') {
        const r = await this.#o.receive(bytes);
        if (!r.ok) return this.#fail(r.error);
        this.notice = '';
        if (r.progress.bundleId !== this.#bundle) {
          this.#bundle = r.progress.bundleId;
          this.#reports = {};
          this.got = [];
        }
        // A part scanned twice must not count its changes twice.
        this.#reports[r.index] ??= r.report;
        if (!this.got.includes(r.index)) this.got = [...this.got, r.index];
        this.total = r.progress.total;
        if (r.progress.complete) {
          const result = Object.values(this.#reports).reduce(addReports, emptyReport());
          this.result = result;
          const clean = reportIsClean(result);
          this.finished = { dir: 'get', at: this.#o.now(), clean };
          await this.#o.markSynced();
          await this.#note('get', clean);
          this.#move('complete');
          return;
        }
      }
    }
  }

  async #rebuild(): Promise<void> {
    if (this.state !== 'showingResponse' || !this.#request) return;
    const r = await this.#o.answer(this.#request, budgetFor(this.tab, this.profile));
    if (r.ok) this.chunks = r.chunks;
    else this.#fail(r.error);
  }

  #fail(e?: PacketError): void {
    this.failure = failureText(e ?? new Error('failed'));
    this.#move('fail');
  }

  #clear(): void {
    this.chunks = [];
    this.got = [];
    this.total = 0;
    this.notice = '';
    this.failure = '';
    this.result = null;
    this.finished = null;
    this.#peer = undefined;
    this.#request = null;
    this.#bundle = '';
    this.#reports = {};
  }
}

import { MAX_DRIFT_MS } from './wire';

export interface ClockState {
  wall: number;
  counter: number;
}

export interface Stamp extends ClockState {
  dev: string;
}

export type ReceiveResult = { ok: true; state: ClockState } | { ok: false; reason: 'clock-drift' };

export interface ClockOptions {
  dev: string;
  now: () => number;
  load?: () => ClockState | null | Promise<ClockState | null>;
  save?: (state: ClockState) => void | Promise<void>;
}

/** Wall, then counter, then device id as a string. Nothing else. */
export function compareStamp(
  a: { wall: number; counter: number; dev?: string },
  b: { wall: number; counter: number; dev?: string }
): number {
  if (a.wall !== b.wall) return a.wall < b.wall ? -1 : 1;
  if (a.counter !== b.counter) return a.counter < b.counter ? -1 : 1;
  const ad = a.dev ?? '';
  const bd = b.dev ?? '';
  return ad === bd ? 0 : ad < bd ? -1 : 1;
}

export class Clock {
  private constructor(
    readonly dev: string,
    private readonly now: () => number,
    private readonly save: ClockOptions['save'],
    private wall: number,
    private counter: number
  ) {}

  /** Starts at max(saved wall, now). A bad saved value is ignored, not thrown on. */
  static async create(opts: ClockOptions): Promise<Clock> {
    const saved = await opts.load?.();
    const ok =
      saved &&
      Number.isSafeInteger(saved.wall) &&
      Number.isSafeInteger(saved.counter) &&
      saved.wall >= 0 &&
      saved.counter >= 0;
    const now = opts.now();
    // Keep the saved counter only when the saved wall still wins, else it restarts.
    const wall = ok ? Math.max(saved.wall, now) : now;
    const counter = ok && saved.wall >= now ? saved.counter : 0;
    return new Clock(opts.dev, opts.now, opts.save, wall, counter);
  }

  get state(): ClockState {
    return { wall: this.wall, counter: this.counter };
  }

  /** Local tick: a stamp strictly greater than every earlier one. */
  async tick(): Promise<Stamp> {
    const now = this.now();
    if (now > this.wall) {
      this.wall = now;
      this.counter = 0;
    } else {
      this.counter += 1;
    }
    const stamp = { wall: this.wall, counter: this.counter, dev: this.dev };
    await this.save?.(this.state);
    return stamp;
  }

  /** Merge a remote stamp. Over the drift limit it is refused and state stays put. */
  async receive(remote: { wall: number; counter: number }): Promise<ReceiveResult> {
    const now = this.now();
    if (remote.wall > now + MAX_DRIFT_MS) return { ok: false, reason: 'clock-drift' };
    const wall = Math.max(this.wall, remote.wall, now);
    let counter: number;
    if (wall === this.wall && wall === remote.wall) {
      counter = Math.max(this.counter, remote.counter) + 1;
    } else if (wall === this.wall) {
      counter = this.counter + 1;
    } else if (wall === remote.wall) {
      counter = remote.counter + 1;
    } else {
      counter = 0;
    }
    this.wall = wall;
    this.counter = counter;
    await this.save?.(this.state);
    return { ok: true, state: this.state };
  }
}

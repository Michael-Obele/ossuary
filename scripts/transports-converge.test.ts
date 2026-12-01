// Umbrella Property 4: one exchange through each Transport converges two replicas.
// One integration example per Transport, with a small generated run count.
import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import {
  Clock,
  makeRequest,
  makeResponse,
  MemoryStore,
  readPacket,
  Replica,
  type Circle
} from '../packages/core/src';
import {
  frameText,
  packFile,
  parseFrameText,
  parseSmsText,
  PROFILES,
  smsText,
  unpackFile
} from '../packages/transport/src';

// Few runs: each run is a full two-way exchange with real crypto.
const RUNS = 5;

const circle: Circle = {
  id: new Uint8Array(8).fill(7),
  key: new Uint8Array(32).fill(8),
  name: 'Demo',
  creator: 'aaaaaaaa'
};

/** Moves sealed chunks through one Transport and back. Throws on any parse failure. */
interface Transport {
  name: string;
  profile: keyof typeof PROFILES;
  carry(chunks: Uint8Array[]): Uint8Array[];
}

const unwrap = <T>(r: { ok: true; value: T } | { ok: false; error: string }): T => {
  if (!r.ok) throw new Error(`transport parse failed: ${r.error}`);
  return r.value;
};

const transports: Transport[] = [
  {
    name: 'QR',
    profile: 'qr',
    carry: (chunks) => chunks.map((c) => unwrap(parseFrameText(frameText(c))))
  },
  {
    name: 'File',
    profile: 'file',
    carry: (chunks) => unwrap(unpackFile(packFile(chunks)))
  },
  {
    name: 'SMS text',
    profile: 'sms',
    // People paste messages one after another, so join with a newline.
    carry: (chunks) => unwrap(parseSmsText(chunks.map(smsText).join('\n')))
  }
];

const writeArb = fc.record({
  k: fc.constantFrom('0123456789ab', 'abcdefghjkmn', '23456789abcd'),
  name: fc.string({ minLength: 1, maxLength: 24 }),
  age: fc.integer({ min: 0, max: 120 })
});
const writesArb = fc.array(writeArb, { minLength: 1, maxLength: 10 });

async function makeReplica(dev: string, wall: number): Promise<Replica> {
  const clock = await Clock.create({ dev, now: () => wall });
  return new Replica({ store: new MemoryStore(), deviceId: dev, clock });
}

async function fill(r: Replica, writes: { k: string; name: string; age: number }[]) {
  for (const w of writes) {
    await r.write('patient', w.k, 'name', w.name);
    await r.write('patient', w.k, 'age', w.age);
  }
}

/** One ask and one answer: `asker` requests, `answerer` replies, `asker` applies. */
async function pull(
  t: Transport,
  asker: Replica,
  answerer: Replica
): Promise<{ applied: number; chunks: number }> {
  const [req] = t.carry([await makeRequest(asker, circle, 1_000)]);
  const read = await readPacket(circle, req);
  if (!read.ok || read.kind !== 'request') throw new Error('request did not read back');
  const sealed = await makeResponse(answerer, circle, read, PROFILES[t.profile].maxSealedBytes);
  let applied = 0;
  for (const chunk of t.carry(sealed)) {
    const got = await readPacket(circle, chunk);
    if (!got.ok || got.kind !== 'response') throw new Error('response did not read back');
    applied += (await asker.apply(got.ops)).applied;
  }
  return { applied, chunks: sealed.length };
}

for (const t of transports) {
  test(`Property 4: exchange over ${t.name} converges two replicas`, async () => {
    await fc.assert(
      fc.asyncProperty(writesArb, writesArb, async (a, b) => {
        const ra = await makeReplica('aaaaaaaa', 2_000);
        const rb = await makeReplica('bbbbbbbb', 3_000);
        await fill(ra, a);
        await fill(rb, b);
        await pull(t, ra, rb);
        await pull(t, rb, ra);
        expect(await ra.digest()).toBe(await rb.digest());
      }),
      { numRuns: RUNS }
    );
  });
}

/** Distinct, hard to compress text so the write set really fills the chunk budget. */
function noise(i: number): string {
  let x = (i + 1) * 2654435761;
  let out = '';
  for (let n = 0; n < 24; n++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    out += String.fromCharCode(33 + ((x >>> 16) % 90));
  }
  return out;
}

// Enough records to pass each profile's own budget, so the multi-chunk join is used.
const MANY: Partial<Record<Transport['profile'], number>> = { qr: 40, file: 4000, sms: 40 };

for (const t of transports) {
  test(`Property 4: a write set larger than one chunk converges over ${t.name}`, async () => {
    const ra = await makeReplica('aaaaaaaa', 2_000);
    const rb = await makeReplica('bbbbbbbb', 3_000);
    const rows = (from: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        k: (from + i).toString(16).padStart(12, '0'),
        name: noise(from + i),
        age: (from + i) % 100
      }));
    const n = MANY[t.profile] ?? 40;
    await fill(ra, rows(0, n));
    await fill(rb, rows(100_000, 3));
    const first = await pull(t, rb, ra);
    expect(first.chunks).toBeGreaterThan(1);
    expect(first.applied).toBeGreaterThan(0);
    await pull(t, ra, rb);
    expect(await ra.digest()).toBe(await rb.digest());
  }, 60_000);
}

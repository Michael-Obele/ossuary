import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const HERE = import.meta.dir;
const REPO = resolve(HERE, '..');
const GUARD = join(HERE, 'check-wire-frozen.ts');
const FREEZE_HOOK = join(REPO, '.kiro/hooks/scripts/freeze-wire.sh');
const TARGET = 'packages/core/src/wire.ts';
const BLOCK_LINE = /^- blocked edit to wire\.ts at /;
const TIMEOUT_MS = 120_000;

// Each case spawns a process, so the run count is capped. An unset or bad value uses the cap.
const CAP = 25;
const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? Math.min(requested, CAP) : CAP;

function sha256(bytes: Uint8Array): string {
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(bytes);
  return hasher.digest('hex');
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

async function spawnIn(cwd: string, cmd: string[], stdin?: Uint8Array) {
  const proc = Bun.spawn(cmd, { cwd, stdin: stdin ?? 'ignore', stdout: 'pipe', stderr: 'pipe' });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  return { code, stdout, stderr };
}

// Each case gets its own folder shaped like the repository, and the folder is removed afterwards.
async function withTempRepo<T>(body: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'ossuary-wire-'));
  try {
    await mkdir(join(dir, 'packages/core/src'), { recursive: true });
    await mkdir(join(dir, '.kiro'), { recursive: true });
    await Bun.write(join(dir, '.kiro/evidence.md'), '# Evidence\n\n## Decisions\n');
    return await body(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function readBytes(path: string): Promise<Uint8Array> {
  return new Uint8Array(await Bun.file(path).arrayBuffer());
}

async function countBlockLines(dir: string): Promise<number> {
  const text = await Bun.file(join(dir, '.kiro/evidence.md')).text();
  return text.split('\n').filter((line) => BLOCK_LINE.test(line)).length;
}

describe('Property 3: frozen-wire guard', () => {
  test(
    'Property 3: The frozen-wire guard rejects any content, from any caller',
    async () => {
      const recorded = new TextEncoder().encode('export const PROTOCOL_VERSION = 1;\n');
      const recordedHash = sha256(recorded);
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            { weight: 1, arbitrary: fc.constant(recorded) },
            { weight: 3, arbitrary: fc.uint8Array({ maxLength: 256 }) }
          ),
          async (content) => {
            await withTempRepo(async (dir) => {
              const wire = join(dir, TARGET);
              await Bun.write(wire, recorded);
              await Bun.write(join(dir, '.kiro/wire.sha256'), `${recordedHash}\n`);
              await Bun.write(wire, content);
              const run = await spawnIn(dir, [process.execPath, GUARD]);
              if (sameBytes(content, recorded)) {
                expect(run.code).toBe(0);
                expect(run.stdout).toContain('wire-freeze pass');
              } else {
                expect(run.code).toBe(1);
                expect(run.stdout).toContain(sha256(content));
                expect(run.stdout).toContain(recordedHash);
              }
              expect(await readBytes(wire)).toEqual(content);
              const record = await Bun.file(join(dir, '.kiro/wire.sha256')).text();
              expect(record.trim()).toBe(recordedHash);
            });
          }
        ),
        { numRuns: RUNS }
      );
    },
    TIMEOUT_MS
  );

  test(
    'Property 3: The freeze hook blocks writes that name wire.ts and passes the rest',
    async () => {
      const toolName = fc.constantFrom(
        'write',
        'fs_write',
        'str_replace',
        'fs_append',
        'delete_file'
      );
      const event = (tool: string, input: unknown): string =>
        JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input });
      // A naming event carries the path with random text around it.
      const naming = fc
        .record({ tool: toolName, before: fc.string(), after: fc.string(), body: fc.string() })
        .map(({ tool, before, after, body }) =>
          event(tool, { path: `${before}${TARGET}${after}`, content: body })
        )
        .map((text) => ({ text, names: true }));
      // The hook's grep also matches near-miss names such as wire_ts, so those are left out here.
      const other = fc
        .record({ tool: toolName, input: fc.jsonValue() })
        .map(({ tool, input }) => event(tool, input))
        .filter((text) => !new RegExp(TARGET).test(text))
        .map((text) => ({ text, names: false }));
      await fc.assert(
        fc.asyncProperty(fc.oneof(naming, other), fc.boolean(), async (call, unfreeze) => {
          await withTempRepo(async (dir) => {
            const wire = join(dir, TARGET);
            const original = 'export const PROTOCOL_VERSION = 1;\n';
            await Bun.write(wire, original);
            if (unfreeze) await Bun.write(join(dir, '.kiro/unfreeze'), '');
            const before = await countBlockLines(dir);
            const run = await spawnIn(dir, [FREEZE_HOOK], new TextEncoder().encode(call.text));
            const blocked = call.names && !unfreeze;
            expect(run.code).toBe(blocked ? 2 : 0);
            expect(await countBlockLines(dir)).toBe(before + (blocked ? 1 : 0));
            if (blocked) expect(run.stderr).toContain('Blocked: packages/core/src/wire.ts');
            expect(await Bun.file(wire).text()).toBe(original);
          });
        }),
        { numRuns: RUNS }
      );
    },
    TIMEOUT_MS
  );
});

describe('frozen-wire guard examples', () => {
  test(
    'skips without a wire file and writes no record',
    async () => {
      await withTempRepo(async (dir) => {
        const run = await spawnIn(dir, [process.execPath, GUARD]);
        expect(run.code).toBe(0);
        expect(run.stdout).toContain('wire-freeze skip');
        expect(await Bun.file(join(dir, '.kiro/wire.sha256')).exists()).toBe(false);
      });
    },
    TIMEOUT_MS
  );

  test(
    'records the hash on the first run and passes',
    async () => {
      await withTempRepo(async (dir) => {
        const bytes = new TextEncoder().encode('export {};\n');
        await Bun.write(join(dir, TARGET), bytes);
        const run = await spawnIn(dir, [process.execPath, GUARD]);
        expect(run.code).toBe(0);
        const record = await Bun.file(join(dir, '.kiro/wire.sha256')).text();
        expect(record.trim()).toBe(sha256(bytes));
      });
    },
    TIMEOUT_MS
  );

  test(
    'passes a mismatch inside an unfreeze window and leaves the record alone',
    async () => {
      await withTempRepo(async (dir) => {
        const recorded = sha256(new TextEncoder().encode('export {};\n'));
        await Bun.write(join(dir, TARGET), 'export const changed = true;\n');
        await Bun.write(join(dir, '.kiro/wire.sha256'), `${recorded}\n`);
        await Bun.write(join(dir, '.kiro/unfreeze'), '');
        const run = await spawnIn(dir, [process.execPath, GUARD]);
        expect(run.code).toBe(0);
        const record = await Bun.file(join(dir, '.kiro/wire.sha256')).text();
        expect(record.trim()).toBe(recorded);
      });
    },
    TIMEOUT_MS
  );
});

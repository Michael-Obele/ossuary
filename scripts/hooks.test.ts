import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO = resolve(import.meta.dir, '..');
const STOP_HOOK = join(REPO, '.kiro/hooks/scripts/green-before-stop.sh');
// The hook keeps its counter at this fixed path, which the live Stop hook also uses.
const COUNTER = '/tmp/ossuary-stop-count';
const TIMEOUT_MS = 120_000;

const FAILING_STUB =
  'console.log("stub verify: step types failed in packages/core");\nprocess.exit(1);\n';
const PASSING_STUB = 'console.log("stub verify: all steps pass");\nprocess.exit(0);\n';

let dir = '';

async function clearCounter(): Promise<void> {
  const counter = Bun.file(COUNTER);
  if (await counter.exists()) await counter.delete();
}

async function setStub(source: string): Promise<void> {
  await Bun.write(join(dir, 'scripts/verify.ts'), source);
}

async function evidence(): Promise<string> {
  return Bun.file(join(dir, '.kiro/evidence.md')).text();
}

// The hook finds scripts/verify.ts from the current directory, so a stop run here only ever
// reaches the stub. Refusing any other folder keeps the real verify out of the test.
async function stop(): Promise<{ code: number; stdout: string }> {
  if (dir === REPO || !dir.startsWith(tmpdir())) throw new Error(`unsafe hook folder: ${dir}`);
  const proc = Bun.spawn([STOP_HOOK], {
    cwd: dir,
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const [stdout, code] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
  return { code, stdout: stdout.trim() };
}

function reasonOf(stdout: string): { decision: string; reason: string } {
  return JSON.parse(stdout) as { decision: string; reason: string };
}

beforeEach(async () => {
  await clearCounter();
  dir = await mkdtemp(join(tmpdir(), 'ossuary-stop-'));
  await mkdir(join(dir, 'scripts'), { recursive: true });
  await mkdir(join(dir, '.kiro'), { recursive: true });
  await Bun.write(join(dir, '.kiro/evidence.md'), '# Evidence\n\n## Decisions\n');
  await setStub(FAILING_STUB);
});

afterEach(async () => {
  await clearCounter();
  await rm(dir, { recursive: true, force: true });
});

describe('Stop_Hook script: green-before-stop.sh', () => {
  test(
    'the first and second failing stops block and carry the failure output',
    async () => {
      const first = await stop();
      expect(first.code).toBe(0);
      const firstBlock = reasonOf(first.stdout);
      expect(firstBlock.decision).toBe('block');
      expect(firstBlock.reason).toContain('try 1 of 3');
      expect(firstBlock.reason).toContain('stub verify: step types failed');

      const second = await stop();
      const secondBlock = reasonOf(second.stdout);
      expect(secondBlock.decision).toBe('block');
      expect(secondBlock.reason).toContain('try 2 of 3');
      expect(await evidence()).not.toContain('verify still failing at stop after 3 tries');
    },
    TIMEOUT_MS
  );

  test(
    'the third failing stop allows the stop and records the line in the evidence file',
    async () => {
      await stop();
      await stop();
      const third = await stop();
      expect(third.code).toBe(0);
      expect(third.stdout).toBe('');
      expect(await evidence()).toContain('verify still failing at stop after 3 tries');
      expect(await Bun.file(COUNTER).exists()).toBe(false);
    },
    TIMEOUT_MS
  );

  test(
    'a passing verify clears the counter, so the next failure starts again at try 1',
    async () => {
      await stop();
      expect((await Bun.file(COUNTER).text()).trim()).toBe('1');

      await setStub(PASSING_STUB);
      const passed = await stop();
      expect(passed.code).toBe(0);
      expect(passed.stdout).toBe('');
      expect(await Bun.file(COUNTER).exists()).toBe(false);

      await setStub(FAILING_STUB);
      const again = await stop();
      expect(reasonOf(again.stdout).reason).toContain('try 1 of 3');
    },
    TIMEOUT_MS
  );
});

// The check every Gate depends on. Run it from the repository root, either as `bun run verify`
// or as `bun scripts/verify.ts --fast` from the Stop hook. The builds and e2e are the slow steps.
import { stat } from 'node:fs/promises';

export type StepOutcome = 'pass' | 'fail' | 'skip';
export type StepResult = { step: string; result: StepOutcome; seconds: number };

// Only a fail fails the run. A skip shows in the table and does not count against the run.
export function exitCodeFor(results: readonly StepResult[]): 0 | 1 {
  return results.some((r) => r.result === 'fail') ? 1 : 0;
}

// Rows keep the order the steps ran in, so a reader can match each row to the pipeline.
export function formatTable(results: readonly StepResult[]): string {
  const width = results.reduce((w, r) => Math.max(w, r.step.length), 'step'.length);
  const header = `${'step'.padEnd(width)}  ${'result'.padEnd(6)}  ${'seconds'.padStart(7)}`;
  const rows = results.map(
    (r) => `${r.step.padEnd(width)}  ${r.result.padEnd(6)}  ${r.seconds.toFixed(2).padStart(7)}`
  );
  return [header, ...rows].join('\n');
}

type Outcome = { result: StepOutcome; output: string };
type Part = { label: string; outcome: Outcome };
type Step = { name: string; slow: boolean; run: (root: string) => Promise<Outcome> };

const BUN = process.execPath;
const TEST_DIRS = ['packages', 'tools', 'scripts', 'apps'];
const SKIPPED_TREE = /(^|\/)(node_modules|\.svelte-kit|build)\//;
// Packages and tools use tsc. The kit and the apps use svelte-check, as their check scripts do.
const TYPE_TARGETS: { dir: string; checker: 'tsc' | 'svelte-check' }[] = [
  { dir: 'packages/core', checker: 'tsc' },
  { dir: 'packages/transport', checker: 'tsc' },
  { dir: 'tools/garage', checker: 'tsc' },
  { dir: 'packages/kit', checker: 'svelte-check' },
  { dir: 'apps/visits', checker: 'svelte-check' },
  { dir: 'apps/tally', checker: 'svelte-check' },
  { dir: 'apps/landing', checker: 'svelte-check' }
];

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function listFiles(root: string, pattern: string, dirs: string[]): Promise<string[]> {
  const found: string[] = [];
  for (const dir of dirs) {
    if (!(await isDirectory(`${root}/${dir}`))) continue;
    const glob = new Bun.Glob(pattern);
    for await (const file of glob.scan({ cwd: `${root}/${dir}`, onlyFiles: true })) {
      if (!SKIPPED_TREE.test(file)) found.push(`${dir}/${file}`);
    }
  }
  return found;
}

async function run(cwd: string, cmd: string[]): Promise<Outcome> {
  const proc = Bun.spawn(cmd, { cwd, stdout: 'pipe', stderr: 'pipe' });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  return { result: code === 0 ? 'pass' : 'fail', output: `${stdout}${stderr}` };
}

// Several sub-checks form one step. The step fails if any part fails, and skips when no part ran.
function combine(parts: Part[], nothingToCheck: string): Outcome {
  if (parts.length === 0) return { result: 'skip', output: nothingToCheck };
  const failed = parts.filter((p) => p.outcome.result === 'fail');
  const output = failed.map((p) => `--- ${p.label}\n${p.outcome.output}`).join('\n');
  return { result: failed.length > 0 ? 'fail' : 'pass', output };
}

async function wireFreeze(root: string): Promise<Outcome> {
  if (!(await Bun.file(`${root}/packages/core/src/wire.ts`).exists())) {
    return { result: 'skip', output: 'packages/core/src/wire.ts does not exist yet' };
  }
  return run(root, [BUN, 'scripts/check-wire-frozen.ts']);
}

async function typeCheck(root: string): Promise<Outcome> {
  const parts: Part[] = [];
  for (const target of TYPE_TARGETS) {
    const sources = await listFiles(root, 'src/**/*.{ts,svelte}', [target.dir]);
    if (sources.length === 0) continue;
    const cmd =
      target.checker === 'tsc'
        ? [BUN, 'x', 'tsc', '--noEmit']
        : [BUN, 'x', 'svelte-check', '--tsconfig', './tsconfig.json'];
    parts.push({ label: target.dir, outcome: await run(`${root}/${target.dir}`, cmd) });
  }
  // The root tsconfig is the only config that covers scripts and e2e, so it runs here too.
  const rootSources = await listFiles(root, '**/*.ts', ['scripts', 'e2e']);
  if (rootSources.length > 0) {
    const outcome = await run(root, [BUN, 'x', 'tsc', '--noEmit', '-p', 'tsconfig.json']);
    parts.push({ label: 'root tsconfig (scripts, e2e)', outcome });
  }
  return combine(parts, 'no workspace has source files yet');
}

async function unitTests(root: string): Promise<Outcome> {
  const testFiles = await listFiles(root, '**/*.test.ts', TEST_DIRS);
  if (testFiles.length === 0) return { result: 'skip', output: 'no test files yet' };
  const dirs: string[] = [];
  for (const dir of TEST_DIRS) {
    if (await isDirectory(`${root}/${dir}`)) dirs.push(dir);
  }
  return run(root, [BUN, 'test', ...dirs]);
}

async function e2e(root: string): Promise<Outcome> {
  const specs = await listFiles(root, '**/*.spec.ts', ['e2e']);
  if (specs.length === 0) return { result: 'skip', output: 'no spec files under e2e' };
  return run(root, [BUN, 'x', 'playwright', 'test']);
}

const STEPS: Step[] = [
  { name: 'wire-freeze', slow: false, run: wireFreeze },
  { name: 'format', slow: false, run: (root) => run(root, [BUN, 'x', 'prettier', '--check', '.']) },
  { name: 'lint', slow: false, run: (root) => run(root, [BUN, 'x', 'eslint', '.']) },
  { name: 'types', slow: false, run: typeCheck },
  { name: 'unit tests', slow: false, run: unitTests },
  {
    name: 'build:visits',
    slow: true,
    run: (root) => run(root, [BUN, 'run', '--filter', 'visits', 'build'])
  },
  {
    name: 'build:tally',
    slow: true,
    run: (root) => run(root, [BUN, 'run', '--filter', 'tally', 'build'])
  },
  {
    name: 'build:landing',
    slow: true,
    run: (root) => run(root, [BUN, 'run', '--filter', 'landing', 'build'])
  },
  { name: 'e2e', slow: true, run: e2e }
];

function tail(text: string, lines: number): string {
  return text.trimEnd().split('\n').slice(-lines).join('\n');
}

if (import.meta.main) {
  const fast = process.argv.includes('--fast');
  const root = process.cwd();
  const results: (StepResult & { output: string })[] = [];
  console.log(fast ? 'verify --fast: builds and e2e are skipped' : 'verify: full pipeline');
  for (const step of STEPS) {
    if (fast && step.slow) {
      results.push({ step: step.name, result: 'skip', seconds: 0, output: 'skipped by --fast' });
      continue;
    }
    console.log(`running ${step.name}`);
    const started = performance.now();
    const outcome = await step.run(root);
    results.push({
      step: step.name,
      result: outcome.result,
      seconds: (performance.now() - started) / 1000,
      output: outcome.output
    });
  }
  for (const failed of results.filter((r) => r.result === 'fail')) {
    console.log(
      `\n--- ${failed.step} failed, last 60 lines of output:\n${tail(failed.output, 60)}`
    );
  }
  console.log(`\n${formatTable(results)}`);
  process.exitCode = exitCodeFor(results);
}

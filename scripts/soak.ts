// Long random run of the core property tests. Random partitions come from sim-property-03 and sim-gen.
import { resolve } from 'node:path';

const DEFAULT_RUNS = 5000;
const repo = resolve(import.meta.dir, '..');

/** The core property test files, relative to the repo root. */
export async function propertyFiles(root = repo): Promise<string[]> {
  const glob = new Bun.Glob('packages/core/test/*property*.test.ts');
  const found = await Array.fromAsync(glob.scan({ cwd: root }));
  return found.sort();
}

export interface SoakResult {
  exitCode: number;
  runs: number;
  files: number;
  seconds: number;
}

/** Runs the properties in a child `bun test`. Its output, including the shrunk counterexample, goes to this terminal. */
export async function runSoak(runs: number, root = repo): Promise<SoakResult> {
  const files = await propertyFiles(root);
  const started = performance.now();
  // Bun's 5 s default per test is too short for 5000-run properties; 10 min per test.
  const proc = Bun.spawn(['bun', 'test', '--timeout', '600000', ...files], {
    cwd: root,
    env: { ...Bun.env, FC_NUM_RUNS: String(runs) },
    stdout: 'inherit',
    stderr: 'inherit'
  });
  const exitCode = await proc.exited;
  return { exitCode, runs, files: files.length, seconds: (performance.now() - started) / 1000 };
}

if (import.meta.main) {
  const requested = Number(Bun.env.FC_NUM_RUNS ?? DEFAULT_RUNS);
  const runs = Number.isInteger(requested) && requested > 0 ? requested : DEFAULT_RUNS;
  const result = await runSoak(runs);
  const verdict = result.exitCode === 0 ? 'PASS' : 'FAIL';
  console.log(
    `soak ${verdict}: ${result.files} property files, ${result.runs} runs each, ${result.seconds.toFixed(1)} s`
  );
  process.exit(result.exitCode === 0 ? 0 : 1);
}

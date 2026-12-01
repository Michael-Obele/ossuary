import { expect, test } from 'bun:test';
import fc from 'fast-check';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { COMPONENT_SPECS, copySpecs } from './copy-specs';

// Property 1: the M0 spec copy is idempotent and leaves the umbrella spec alone.
const UMBRELLA = 'ossuary-full-build';
const SCRATCH = resolve(import.meta.dir, '../node_modules/.cache');
const CAP = 25;
const requested = Number(Bun.env.FC_NUM_RUNS);
const RUNS = Number.isInteger(requested) && requested > 0 ? Math.min(requested, CAP) : CAP;

type Files = Record<string, string>;
const fileSet = fc.dictionary(
  fc.stringMatching(/^[a-z]{1,6}(\/[a-z]{1,6})?\.md$/),
  fc.string({ maxLength: 40 }),
  { maxKeys: 4 }
);

async function write(root: string, files: Files) {
  for (const [rel, text] of Object.entries(files)) {
    const path = join(root, rel);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  }
}

// Map of relative path to file text; a path that is both file and folder is skipped by the generator's `write` order.
async function snapshot(root: string, rel = ''): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const entry of await readdir(join(root, rel), { withFileTypes: true })) {
    const next = join(rel, entry.name);
    if (entry.isDirectory()) {
      for (const [k, v] of await snapshot(root, next)) out.set(k, v);
    } else out.set(next, await readFile(join(root, next), 'utf8'));
  }
  return out;
}

// Generated keys can clash (a/b.md vs a.md is fine, but x.md vs x.md/y.md is not), so write only if it works.
async function tryWrite(root: string, files: Files): Promise<boolean> {
  try {
    await write(root, files);
    return true;
  } catch {
    return false;
  }
}

test('Property 1: spec copy is idempotent and leaves the umbrella spec alone', async () => {
  await mkdir(SCRATCH, { recursive: true });
  await fc.assert(
    fc.asyncProperty(
      fileSet,
      fc.record(Object.fromEntries(COMPONENT_SPECS.map((n) => [n, fileSet]))),
      fc.subarray([...COMPONENT_SPECS]),
      fc.record(Object.fromEntries(COMPONENT_SPECS.map((n) => [n, fileSet]))),
      fc.integer({ min: 1, max: 3 }),
      async (umbrella, sourceFiles, stale, staleFiles, times) => {
        const dir = await mkdtemp(join(SCRATCH, 'copy-specs-'));
        try {
          const source = join(dir, 'source');
          const target = join(dir, 'target');
          const names = COMPONENT_SPECS as readonly string[];
          for (const n of names) {
            await mkdir(join(source, n), { recursive: true });
            if (!(await tryWrite(join(source, n), (sourceFiles as Record<string, Files>)[n])))
              return;
          }
          await mkdir(join(target, UMBRELLA), { recursive: true });
          if (!(await tryWrite(join(target, UMBRELLA), umbrella))) return;
          for (const n of stale) {
            await mkdir(join(target, n), { recursive: true });
            await tryWrite(join(target, n), (staleFiles as Record<string, Files>)[n]);
          }
          const before = await snapshot(join(target, UMBRELLA));
          for (let i = 0; i < times; i++) await copySpecs(source, target);

          expect((await readdir(target)).sort()).toEqual([...names, UMBRELLA].sort());
          expect(await snapshot(join(target, UMBRELLA))).toEqual(before);
          for (const n of names) {
            expect(await snapshot(join(target, n))).toEqual(await snapshot(join(source, n)));
          }
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      }
    ),
    { numRuns: RUNS }
  );
});

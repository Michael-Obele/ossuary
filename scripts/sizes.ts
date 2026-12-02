// Build sizes against docs/ux.md section 7. Run after `bun run --filter <app> build`.
// First load = the entry chunks and the static imports they reach, plus the root layout
// chunk (node 0), which every route loads. Route chunks are lazy and reported separately.
// shortcut: first load follows static imports only. Dynamic route chunks are not counted,
// upgrade to a browser-side measurement if a route's own chunk needs a budget.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

export const FIRST_LOAD_BUDGET = 200 * 1024; // gzip bytes
// The landing page is prerendered and has no worker, so it gets a smaller first-load budget
// and no precache budget. Its one effect (the beam) must stay in a lazy chunk.
export const LANDING_FIRST_LOAD_BUDGET = 150 * 1024;
export const PRECACHE_BUDGET = 1.5 * 1024 * 1024; // raw bytes

const IMPORT_RE = /(?:from|import)\s*(["'`])(\.{1,2}\/[^"'`]+)\1/g;

/** Relative static import specifiers in a minified chunk. Exported for the test. */
export function staticImports(source: string): string[] {
  return [...source.matchAll(IMPORT_RE)].map((m) => m[2]);
}

/** Absolute paths of the files reached from `entries` through static imports. */
export function firstLoadFiles(buildDir: string, entries: string[]): string[] {
  const seen = new Set<string>();
  const queue = entries.map((e) => resolve(buildDir, e));
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    if (!file.endsWith('.js')) continue;
    for (const spec of staticImports(readFileSync(file, 'utf8'))) {
      queue.push(resolve(dirname(file), spec));
    }
  }
  return [...seen];
}

/** Precache URLs from the worker's manifest, mapped to files under the build dir. */
export function precacheFiles(buildDir: string): string[] {
  // An app without a service worker (the landing page) precaches nothing.
  if (!existsSync(join(buildDir, 'sw.js'))) return [];
  const sw = readFileSync(join(buildDir, 'sw.js'), 'utf8');
  const urls = [...sw.matchAll(/url:`([^`]+)`/g)].map((m) => m[1]);
  return urls.map((u) => join(buildDir, u === '/' ? 'index.html' : u));
}

function gzipSize(file: string): number {
  return Bun.gzipSync(readFileSync(file)).byteLength;
}

function rawSize(file: string): number {
  return statSync(file).size;
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .map((f) => join(dir, String(f)))
    .filter((f) => statSync(f).isFile());
}

export interface AppSizes {
  app: string;
  firstLoadGzip: number;
  lazyGzip: number;
  precacheRaw: number;
  cssGzip: number;
  largestLazy: Array<{ file: string; gzip: number }>;
  misses: string[];
}

export function measureApp(
  root: string,
  app: string,
  firstLoadBudget = FIRST_LOAD_BUDGET,
  allNodes = false
): AppSizes {
  const buildDir = join(root, 'apps', app, 'build');
  const immutable = join(buildDir, '_app', 'immutable');
  // A one-page prerendered site loads its page node on the first visit too, so it counts all nodes.
  const nodeZero = listFiles(join(immutable, 'nodes')).filter(
    (f) => allNodes || /\/0\.[^/]+\.js$/.test(f)
  );
  const entries = [
    entryFile(buildDir, 'start'),
    entryFile(buildDir, 'app'),
    ...nodeZero.map((f) => relative(buildDir, f))
  ];
  const first = firstLoadFiles(buildDir, entries).filter((f) => f.endsWith('.js'));
  const firstSet = new Set(first);
  const firstLoadGzip = first.reduce((sum, f) => sum + gzipSize(f), 0);

  const lazy = listFiles(immutable)
    .filter((f) => f.endsWith('.js') && !firstSet.has(f))
    .map((f) => ({ file: relative(buildDir, f), gzip: gzipSize(f) }))
    .sort((a, b) => b.gzip - a.gzip);
  const lazyGzip = lazy.reduce((sum, f) => sum + f.gzip, 0);

  const precacheRaw = precacheFiles(buildDir)
    .filter(existsSync)
    .reduce((sum, f) => sum + rawSize(f), 0);

  const cssGzip = listFiles(immutable)
    .filter((f) => f.endsWith('.css'))
    .reduce((sum, f) => sum + gzipSize(f), 0);

  const misses: string[] = [];
  if (firstLoadGzip > firstLoadBudget)
    misses.push(`first load ${firstLoadGzip} B gzip > ${firstLoadBudget} B`);
  if (precacheRaw > PRECACHE_BUDGET)
    misses.push(`precache ${precacheRaw} B > ${PRECACHE_BUDGET} B`);
  return {
    app,
    firstLoadGzip,
    lazyGzip,
    precacheRaw,
    cssGzip,
    largestLazy: lazy.slice(0, 5),
    misses
  };
}

/** Vite adds a hash to entry names, so find the file by its stem. Path relative to the build. */
function entryFile(buildDir: string, stem: string): string {
  const dir = join(buildDir, '_app', 'immutable', 'entry');
  const hit = listFiles(dir).find((f) =>
    f
      .split('/')
      .pop()!
      .startsWith(stem + '.')
  );
  if (!hit) throw new Error(`no ${stem} entry in ${dir}`);
  return relative(buildDir, hit);
}

const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;

if (import.meta.main) {
  const root = resolve(import.meta.dir, '..');
  const budgets: Record<string, number> = {
    visits: FIRST_LOAD_BUDGET,
    tally: FIRST_LOAD_BUDGET,
    landing: LANDING_FIRST_LOAD_BUDGET
  };
  const results = Object.entries(budgets).map(([app, budget]) => ({
    ...measureApp(root, app, budget, app === 'landing'),
    budget
  }));
  for (const r of results) {
    console.log(`## ${r.app}`);
    console.log(`- first load JS, gzip: ${kb(r.firstLoadGzip)} (budget ${kb(r.budget)})`);
    console.log(`- lazy chunks, gzip: ${kb(r.lazyGzip)}`);
    console.log(`- css, gzip: ${kb(r.cssGzip)}`);
    if (r.app !== 'landing') console.log(`- precache, raw: ${kb(r.precacheRaw)} (budget 1.5 MB)`);
    for (const f of r.largestLazy) console.log(`  - lazy ${f.file}: ${kb(f.gzip)} gzip`);
    for (const m of r.misses) console.log(`- MISS: ${m}`);
  }
  process.exitCode = results.some((r) => r.misses.length > 0) ? 1 : 0;
}

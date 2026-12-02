// Read-only checks for the submission rules and the design invariants. Run from the repository
// root. Each check prints pass or fail, and the run exits 1 when any check fails. Git is called
// only with read commands: check-ignore, rev-parse and log.
import { stat } from 'node:fs/promises';

const SUBMISSION_START = '2026-10-30';
const APP_NAMES = ['visits', 'tally'];
// The Capacitor copies under android/app/src/main/assets are generated and git-ignored.
export const SKIPPED_TREE =
  /(^|\/)(node_modules|\.svelte-kit|build|android\/app\/src\/main\/assets)\//;
const TEXT_FILE = /\.(md|svelte|ts|js|mjs|cjs|css|html|json|toml|txt|svg|webmanifest|ya?ml)$/i;
const DASH = /[\u2013\u2014]/;
const ON_DIRECTIVE = /(^|\s)on:[a-z]/;
const REACTIVE_STATEMENT = /(^|[;{])\s*\$:/;
const ZOD_NAME = /^(zod$|zod-|@zod\/)/;

type Verdict = { name: string; ok: boolean; detail: string };
type Captured = { code: number; stdout: string; stderr: string };
type Manifest = {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function capture(cmd: string[]): Promise<Captured> {
  const proc = Bun.spawn(cmd, { cwd: process.cwd(), stdout: 'pipe', stderr: 'pipe' });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  return { code, stdout, stderr };
}

// Paths are returned relative to the repository root, and skipped trees never appear.
async function filesUnder(dirs: string[], pattern: string): Promise<string[]> {
  const found: string[] = [];
  for (const dir of dirs) {
    if (!(await isDirectory(dir))) continue;
    for await (const file of new Bun.Glob(pattern).scan({ cwd: dir, onlyFiles: true })) {
      const path = `${dir}/${file}`;
      if (!SKIPPED_TREE.test(path)) found.push(path);
    }
  }
  return found;
}

async function readManifest(path: string): Promise<Manifest | undefined> {
  try {
    return JSON.parse(await Bun.file(path).text()) as Manifest;
  } catch {
    return undefined;
  }
}

function dependencyNames(manifest: Manifest): string[] {
  return [
    manifest.dependencies,
    manifest.devDependencies,
    manifest.peerDependencies,
    manifest.optionalDependencies
  ].flatMap((deps) => Object.keys(deps ?? {}));
}

// Returns the first line number (from 1) of a line that matches one of the patterns, or 0.
function firstMatchingLine(text: string, patterns: RegExp[]): number {
  const index = text.split('\n').findIndex((line) => patterns.some((p) => p.test(line)));
  return index + 1;
}

async function kiroNotIgnored(): Promise<Verdict> {
  const name = 'kiro-not-ignored';
  const check = await capture(['git', 'check-ignore', '.kiro/progress.md']);
  // git check-ignore exits 1 and prints nothing when the path is not ignored.
  const ok = check.code === 1 && check.stdout.trim() === '';
  const detail = ok
    ? 'git check-ignore prints nothing for .kiro/progress.md'
    : `git check-ignore exit ${check.code}: ${(check.stdout + check.stderr).trim()}`;
  return { name, ok, detail };
}

async function noCommitBeforeSubmission(): Promise<Verdict> {
  const name = 'no-commit-before-submission';
  const head = await capture(['git', 'rev-parse', '--verify', '--quiet', 'HEAD']);
  if (head.code === 1) return { name, ok: true, detail: 'no commits yet' };
  if (head.code !== 0) return { name, ok: false, detail: head.stderr.trim() };
  const log = await capture(['git', 'log', '--format=%cI']);
  if (log.code !== 0) return { name, ok: false, detail: `git log failed: ${log.stderr.trim()}` };
  const dates = log.stdout.split('\n').filter((line) => line.length > 0);
  // The calendar date in each commit's own offset is compared with the period start.
  const early = dates.find((iso) => iso.slice(0, 10) < SUBMISSION_START);
  return early
    ? { name, ok: false, detail: `commit dated ${early}, before ${SUBMISSION_START}` }
    : { name, ok: true, detail: `${dates.length} commit(s), none before ${SUBMISSION_START}` };
}

async function licenseIsMit(): Promise<Verdict> {
  const name = 'license-mit-holder-year';
  const file = Bun.file('LICENSE');
  if (!(await file.exists())) return { name, ok: false, detail: 'LICENSE is missing' };
  const text = await file.text();
  const mit = /MIT License/.test(text) && /Permission is hereby granted, free of charge/.test(text);
  const holder = /Copyright (\(c\)|\u00a9) 2026 Michael Obubelebra Amachree/.test(text);
  const ok = mit && holder;
  const detail = ok
    ? 'MIT text, holder Michael Obubelebra Amachree, year 2026'
    : `MIT text found: ${mit}; holder and year line found: ${holder}`;
  return { name, ok, detail };
}

async function twoSvelteKitAppFolders(): Promise<Verdict> {
  const name = 'two-sveltekit-app-folders';
  const problems: string[] = [];
  for (const app of APP_NAMES) {
    const manifest = await readManifest(`apps/${app}/package.json`);
    if (!manifest) {
      problems.push(`apps/${app}/package.json is missing or unreadable`);
      continue;
    }
    if (manifest.name !== app) problems.push(`apps/${app} is named ${manifest.name}`);
    if (!dependencyNames(manifest).includes('@sveltejs/kit')) {
      problems.push(`apps/${app} does not depend on @sveltejs/kit`);
    }
  }
  const ok = problems.length === 0;
  const detail = ok
    ? 'apps/visits and apps/tally are separate SvelteKit projects named visits and tally'
    : problems.join('; ');
  return { name, ok, detail };
}

async function noUnfreezeFile(): Promise<Verdict> {
  const name = 'no-unfreeze-file';
  const present = await Bun.file('.kiro/unfreeze').exists();
  return {
    name,
    ok: !present,
    detail: present ? '.kiro/unfreeze exists, so no Gate can pass' : '.kiro/unfreeze is absent'
  };
}

async function thirdPartyMatchesGenerator(): Promise<Verdict> {
  const name = 'third-party-matches-generator';
  const doc = Bun.file('THIRD_PARTY.md');
  if (!(await doc.exists())) {
    return { name, ok: true, detail: 'THIRD_PARTY.md is not due yet (M8), so nothing to compare' };
  }
  if (!(await Bun.file('scripts/third-party.ts').exists())) {
    return { name, ok: false, detail: 'THIRD_PARTY.md exists but scripts/third-party.ts does not' };
  }
  // The generator is asked for its output on stdout with --print, so this check writes nothing.
  const generated = await capture([process.execPath, 'scripts/third-party.ts', '--print']);
  if (generated.code !== 0) {
    return {
      name,
      ok: false,
      detail: `--print exit ${generated.code}: ${generated.stderr.trim()}`
    };
  }
  const same = generated.stdout === (await doc.text());
  return {
    name,
    ok: same,
    detail: same
      ? 'THIRD_PARTY.md matches the generator output'
      : 'THIRD_PARTY.md differs from the generator output'
  };
}

async function noZodDependency(): Promise<Verdict> {
  const name = 'no-zod-dependency';
  const manifests = [
    'package.json',
    ...(await filesUnder(['packages', 'tools', 'apps'], '*/package.json'))
  ];
  const problems: string[] = [];
  for (const path of manifests) {
    const manifest = await readManifest(path);
    if (!manifest) {
      problems.push(`${path} is unreadable`);
      continue;
    }
    for (const dep of dependencyNames(manifest)) {
      if (ZOD_NAME.test(dep)) problems.push(`${path} lists ${dep}`);
    }
  }
  const ok = problems.length === 0;
  return {
    name,
    ok,
    detail: ok ? `no zod dependency in ${manifests.length} package.json files` : problems.join('; ')
  };
}

async function noOnDirectiveOrReactiveStatement(): Promise<Verdict> {
  const name = 'no-on-directive-or-reactive-statement';
  const files = await filesUnder(['apps', 'packages/kit'], '**/*.{svelte,ts,js}');
  const hits: string[] = [];
  for (const file of files) {
    const line = firstMatchingLine(await Bun.file(file).text(), [ON_DIRECTIVE, REACTIVE_STATEMENT]);
    if (line > 0) hits.push(`${file}:${line}`);
  }
  const ok = hits.length === 0;
  return {
    name,
    ok,
    detail: ok
      ? `no on: directive or $: statement in ${files.length} source files`
      : hits.join('; ')
  };
}

async function noEmOrEnDash(): Promise<Verdict> {
  const name = 'no-em-or-en-dash';
  const candidates = await filesUnder(['docs', 'apps', 'packages/kit'], '**/*');
  if (await Bun.file('README.md').exists()) candidates.push('README.md');
  const textFiles = candidates.filter((path) => TEXT_FILE.test(path));
  const hits: string[] = [];
  for (const file of textFiles) {
    const line = firstMatchingLine(await Bun.file(file).text(), [DASH]);
    if (line > 0) hits.push(`${file}:${line}`);
  }
  const ok = hits.length === 0;
  return {
    name,
    ok,
    detail: ok ? `no dash characters in ${textFiles.length} text files` : hits.join('; ')
  };
}

async function noServerRoutes(): Promise<Verdict> {
  const name = 'no-server-routes';
  const found = [
    ...(await filesUnder(['apps'], '**/+server.{ts,js}')),
    ...(await filesUnder(['apps'], '**/+page.server.{ts,js}'))
  ];
  const ok = found.length === 0;
  return {
    name,
    ok,
    detail: ok ? 'no +server or +page.server file under apps' : found.join('; ')
  };
}

const CHECKS: (() => Promise<Verdict>)[] = [
  kiroNotIgnored,
  noCommitBeforeSubmission,
  licenseIsMit,
  twoSvelteKitAppFolders,
  noUnfreezeFile,
  thirdPartyMatchesGenerator,
  noZodDependency,
  noOnDirectiveOrReactiveStatement,
  noEmOrEnDash,
  noServerRoutes
];

if (import.meta.main) {
  let failed = 0;
  for (const check of CHECKS) {
    const verdict = await check();
    console.log(`${verdict.ok ? 'pass' : 'fail'} ${verdict.name}: ${verdict.detail}`);
    if (!verdict.ok) failed += 1;
  }
  console.log(`checks failed: ${failed} of ${CHECKS.length}`);
  process.exitCode = failed > 0 ? 1 : 0;
}

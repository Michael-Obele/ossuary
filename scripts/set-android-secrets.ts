// Sets the four Android signing secrets that the release workflow reads, from a filled text file.
// Passwords reach keytool and gh through environment variables and stdin, never as arguments or logs.
import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';

export const REPO = 'Michael-Obele/ossuary';
export const REQUIRED_KEYS = [
  'ANDROID_KEYSTORE_PASSWORD',
  'ANDROID_KEY_PASSWORD',
  'ANDROID_KEY_ALIAS',
  'KEYSTORE_FILE',
  'DNAME'
] as const;
export const SECRET_NAMES = [
  'ANDROID_KEYSTORE_BASE64',
  'ANDROID_KEYSTORE_PASSWORD',
  'ANDROID_KEY_ALIAS',
  'ANDROID_KEY_PASSWORD'
] as const;
const PASSWORD_KEYS = ['ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_PASSWORD'] as const;
const MIN_PASSWORD_LENGTH = 8;
const BAD_PASSWORD_CHARS = /[\s'"\\]/;
const ALIAS_PATTERN = /^[A-Za-z0-9_-]+$/;
const KEYTOOL_FALLBACK = '/opt/android-studio/jbr/bin/keytool';

// Reads KEY=value lines. Blank lines and lines starting with # are skipped.
export function parseSecretsFile(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const eq = line.indexOf('=');
    if (line === '' || line.startsWith('#') || eq < 0) continue;
    values[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return values;
}

// Returns one message per problem. Messages name keys, never values.
export function validateSecrets(values: Record<string, string>, trackedByGit: boolean): string[] {
  const errors: string[] = [];
  if (trackedByGit) {
    errors.push(
      'android-secrets.txt is tracked by git. Untrack it first. It must never be committed.'
    );
  }
  for (const key of REQUIRED_KEYS) {
    if (!values[key]) errors.push(`${key} is empty.`);
  }
  for (const key of PASSWORD_KEYS) {
    const value = values[key];
    if (!value) continue;
    if (value.length < MIN_PASSWORD_LENGTH) {
      errors.push(`${key} is shorter than ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (BAD_PASSWORD_CHARS.test(value)) {
      errors.push(`${key} has a space, quote, backslash or newline.`);
    }
  }
  const alias = values.ANDROID_KEY_ALIAS;
  if (alias && !ALIAS_PATTERN.test(alias)) {
    errors.push('ANDROID_KEY_ALIAS may use only letters, digits, dash and underscore.');
  }
  return errors;
}

// Passwords are not in these arguments. keytool reads them from the environment names given here.
export function keytoolCreateArgs(
  keytool: string,
  keystorePath: string,
  alias: string,
  dname: string
): string[] {
  return [
    keytool,
    '-genkeypair',
    '-keystore',
    keystorePath,
    // JKS keeps a separate key password, which the release job needs.
    '-storetype',
    'JKS',
    '-alias',
    alias,
    '-keyalg',
    'RSA',
    '-keysize',
    '2048',
    '-validity',
    '10000',
    '-dname',
    dname,
    '-storepass:env',
    'ANDROID_KEYSTORE_PASSWORD',
    '-keypass:env',
    'ANDROID_KEY_PASSWORD'
  ];
}

export function keytoolListArgs(keytool: string, keystorePath: string, alias: string): string[] {
  return [
    keytool,
    '-list',
    '-v',
    '-keystore',
    keystorePath,
    '-storetype',
    'JKS',
    '-alias',
    alias,
    '-storepass:env',
    'ANDROID_KEYSTORE_PASSWORD'
  ];
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function run(cmd: string[], env: Record<string, string> = {}, stdin?: string) {
  const proc = Bun.spawn(cmd, {
    env: { ...process.env, ...env },
    stdin: stdin === undefined ? 'ignore' : new Blob([stdin]),
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  return { code, stdout, stderr };
}

function findKeytool(): string | null {
  const onPath = Bun.which('keytool');
  if (onPath) return onPath;
  return existsSync(KEYTOOL_FALLBACK) ? KEYTOOL_FALLBACK : null;
}

async function isTrackedByGit(repoRoot: string, path: string): Promise<boolean> {
  const rel = relative(repoRoot, path);
  if (rel === '' || rel.startsWith('..') || resolve(repoRoot, rel) !== path) return false;
  const { stdout } = await run(['git', 'ls-files', '--', rel], {}, undefined);
  return stdout.trim() !== '';
}

async function main(argv: string[]): Promise<void> {
  const dryRun = argv.includes('--dry-run');
  const fileFlag = argv.indexOf('--file');
  const fileArg = fileFlag >= 0 ? argv[fileFlag + 1] : undefined;
  if (fileFlag >= 0 && !fileArg) fail('--file needs a path.');

  const repoRoot = resolve(import.meta.dir, '..');
  const secretsPath = resolve(repoRoot, fileArg ?? 'android-secrets.txt');
  const secretsFile = Bun.file(secretsPath);
  if (!(await secretsFile.exists())) {
    fail(
      `${secretsPath} not found. Copy scripts/android-secrets.example.txt to android-secrets.txt and fill it in.`
    );
  }

  const values = parseSecretsFile(await secretsFile.text());
  const errors = validateSecrets(values, await isTrackedByGit(repoRoot, secretsPath));
  if (errors.length > 0) {
    for (const error of errors) console.error(`Not ready: ${error}`);
    process.exit(1);
  }
  console.log(`Input file OK: ${secretsPath}`);

  const keytool = findKeytool();
  if (!keytool) fail('keytool not found on PATH or at /opt/android-studio/jbr/bin/keytool.');
  console.log(`keytool: ${keytool}`);

  const keystorePath = resolve(repoRoot, values.KEYSTORE_FILE);
  const keystoreExists = existsSync(keystorePath);
  console.log(
    keystoreExists
      ? `Keystore exists, not overwritten: ${keystorePath}`
      : `Keystore missing, would be created: ${keystorePath}`
  );

  const auth = await run(['gh', 'auth', 'status']);
  const repo = await run(['gh', 'repo', 'view', REPO, '--json', 'nameWithOwner']);
  if (dryRun) {
    console.log(`gh signed in: ${auth.code === 0 ? 'yes' : 'no'}`);
    console.log(`Repo ${REPO} reachable: ${repo.code === 0 ? 'yes' : 'no'}`);
    console.log(`Would set: ${SECRET_NAMES.join(', ')}`);
    console.log('Dry run. Nothing written.');
    process.exit(auth.code === 0 && repo.code === 0 ? 0 : 1);
  }
  if (auth.code !== 0) fail(`gh is not signed in. Run gh auth login first.\n${auth.stderr.trim()}`);
  if (repo.code !== 0) fail(`Repo ${REPO} is not reachable.\n${repo.stderr.trim()}`);

  const passwordEnv = {
    ANDROID_KEYSTORE_PASSWORD: values.ANDROID_KEYSTORE_PASSWORD,
    ANDROID_KEY_PASSWORD: values.ANDROID_KEY_PASSWORD
  };
  if (!keystoreExists) {
    const created = await run(
      keytoolCreateArgs(keytool, keystorePath, values.ANDROID_KEY_ALIAS, values.DNAME),
      passwordEnv
    );
    if (created.code !== 0)
      fail(`keytool could not create the keystore.\n${created.stderr.trim()}`);
    console.log(`Keystore created: ${keystorePath}`);
  }

  const listed = await run(
    keytoolListArgs(keytool, keystorePath, values.ANDROID_KEY_ALIAS),
    passwordEnv
  );
  const fingerprint = /SHA256:\s*([0-9A-F:]+)/.exec(listed.stdout)?.[1];
  if (listed.code !== 0 || !fingerprint) {
    fail(
      `Could not open the keystore or find the alias. Check the passwords and alias.\n${listed.stderr.trim()}`
    );
  }

  const keystoreBase64 = Buffer.from(await Bun.file(keystorePath).arrayBuffer()).toString('base64');
  const secretValues: Record<(typeof SECRET_NAMES)[number], string> = {
    ANDROID_KEYSTORE_BASE64: keystoreBase64,
    ANDROID_KEYSTORE_PASSWORD: values.ANDROID_KEYSTORE_PASSWORD,
    ANDROID_KEY_ALIAS: values.ANDROID_KEY_ALIAS,
    ANDROID_KEY_PASSWORD: values.ANDROID_KEY_PASSWORD
  };
  for (const name of SECRET_NAMES) {
    const set = await run(['gh', 'secret', 'set', name, '--repo', REPO], {}, secretValues[name]);
    if (set.code !== 0) fail(`gh could not set ${name}.\n${set.stderr.trim()}`);
    console.log(`Set ${name}`);
  }
  console.log(`Done. Keystore SHA-256: ${fingerprint}`);
}

if (import.meta.main) await main(Bun.argv.slice(2));

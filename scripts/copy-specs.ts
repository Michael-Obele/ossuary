import { cp, mkdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const COMPONENT_SPECS = [
  'sync-core',
  'transport-and-kit',
  'visits-app',
  'tally-app',
  'garage-and-lab',
  'release-finish'
] as const;

// Replaces only the six named folders, so ossuary-full-build and anything else stays untouched.
export async function copySpecs(sourceRoot: string, targetRoot: string): Promise<string[]> {
  await mkdir(targetRoot, { recursive: true });
  for (const name of COMPONENT_SPECS) {
    const target = join(targetRoot, name);
    await rm(target, { recursive: true, force: true });
    await cp(join(sourceRoot, name), target, { recursive: true });
  }
  return [...COMPONENT_SPECS];
}

if (import.meta.main) {
  const repo = resolve(import.meta.dir, '..');
  const copied = await copySpecs(join(repo, 'plan/kiro/specs'), join(repo, '.kiro/specs'));
  console.log(`copied ${copied.length} spec folders: ${copied.join(', ')}`);
}

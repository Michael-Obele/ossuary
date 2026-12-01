import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { collectDependencies, licenceOf, renderThirdParty } from './third-party';

describe('licenceOf', () => {
  test('reads the SPDX string, the old object form and the licenses array', () => {
    expect(licenceOf({ license: 'MIT' })).toBe('MIT');
    expect(licenceOf({ license: { type: 'ISC' } })).toBe('ISC');
    expect(licenceOf({ licenses: [{ type: 'MIT' }, 'Apache-2.0'] })).toBe('MIT OR Apache-2.0');
    expect(licenceOf({})).toBeUndefined();
  });
});

describe('renderThirdParty', () => {
  test('writes one table row per dependency', () => {
    const text = renderThirdParty([
      { name: 'valibot', version: '1.5.0', licence: 'MIT', usedBy: ['packages/core'] }
    ]);
    expect(text).toMatch(/\| valibot +\| 1\.5\.0 +\| MIT +\| packages\/core +\|/);
  });
});

describe('collectDependencies on this repo', () => {
  test('finds a licence for every runtime dependency and skips workspace packages', async () => {
    const { dependencies, missing } = await collectDependencies(resolve(import.meta.dir, '..'));
    expect(missing).toEqual([]);
    const names = dependencies.map((d) => d.name);
    expect(names).toContain('valibot');
    expect(names.some((n) => n.startsWith('@ossuary/'))).toBe(false);
  });
});

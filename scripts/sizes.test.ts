import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { firstLoadFiles, staticImports } from './sizes';

test('static imports read both quote styles and skip dynamic import()', () => {
  const src = 'import{a as b}from"./x.js";import"./y.js";import("./lazy.js");from`./z.js`;';
  expect(staticImports(src)).toEqual(['./x.js', './y.js', './z.js']);
});

test('first load follows static imports and leaves out lazy chunks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sizes-'));
  mkdirSync(join(dir, 'c'));
  writeFileSync(join(dir, 'entry.js'), 'import{x}from"./c/shared.js";import("./c/lazy.js");');
  writeFileSync(join(dir, 'c', 'shared.js'), 'export const x=1;');
  writeFileSync(join(dir, 'c', 'lazy.js'), 'export const y=2;');
  const files = firstLoadFiles(dir, ['entry.js']).map((f) => f.slice(dir.length + 1));
  expect(files.sort()).toEqual(['c/shared.js', 'entry.js']);
});

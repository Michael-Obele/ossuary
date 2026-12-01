import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FACE_TO_FACE, lastSeenLabel, pairErrorText } from '../src/pair-view';

// Same ban list as messages.test.ts, applied to what the .svelte files show people.
const JARGON =
  /\b(CRDT|HLC|vector|ops?|envelope|packet|payload|AEAD|tamper|schema|malformed|rejected|bytes?)\b/i;
const DASH = /[\u2014\u2013]/;

const dir = join(import.meta.dir, '../src/components');

/** Words a person can read: template text plus quoted sentences in the script. */
function visibleText(source: string): string[] {
  const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[1] ?? '';
  const template = source
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  const out: string[] = [];
  const noComments = script.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
  for (const m of noComments.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
    if (m[2].includes(' ') && !m[2].startsWith('@') && !/^(rounded|flex|w-|space)/.test(m[2]))
      out.push(m[2]);
  }
  // Text between tags, attribute values that are shown (aria-label, title, placeholder).
  for (const m of template.matchAll(/>([^<>{}]+)</g)) out.push(m[1].trim());
  for (const m of template.matchAll(/\b(?:aria-label|title|placeholder|alt)="([^"{}]+)"/g))
    out.push(m[1]);
  for (const m of template.matchAll(/'([^']*\s[^']*)'/g)) out.push(m[1]);
  return out.filter((t) => t.length > 0);
}

describe('plain words in .svelte files', () => {
  const files = readdirSync(dir).filter((f) => f.endsWith('.svelte'));
  test('there are components to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(12);
  });
  for (const f of files) {
    test(f, () => {
      const texts = visibleText(readFileSync(join(dir, f), 'utf8'));
      expect(texts.length).toBeGreaterThan(0);
      for (const t of texts) {
        expect(t).not.toMatch(JARGON);
        expect(t).not.toMatch(DASH);
      }
    });
  }
});

describe('plain words in pair-view.ts', () => {
  const named = (name: string) => Object.assign(new Error('x'), { name });
  const texts = [
    FACE_TO_FACE,
    pairErrorText(named('AlreadyInCircle') as never),
    pairErrorText(named('BadName') as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'BadLink' }) as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'UnsupportedVersion' }) as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'Other' }) as never),
    lastSeenLabel(undefined, 0),
    lastSeenLabel(0, 3_600_000)
  ];
  test('every sentence is plain', () => {
    for (const t of texts) {
      expect(t).not.toMatch(JARGON);
      expect(t).not.toMatch(DASH);
    }
  });
});

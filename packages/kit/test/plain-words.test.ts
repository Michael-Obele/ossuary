import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEAVE_DEMO, WELCOME } from '../src/demo-mode';
import { ANSWER_LABEL, ASK_LABEL, MATCH_LINE, OTHER_DIRECTION, TABS } from '../src/sync-view';
import {
  JOIN_DOORS,
  JOIN_DOOR_HINTS,
  NATIVE_CODE_NOTE,
  SHARE_WARNINGS,
  lastSeenLabel,
  nameCount,
  pairErrorText,
  readJoinText,
  startBlockReason
} from '../src/pair-view';

// Same ban list as messages.test.ts, applied to what the .svelte files show people.
const JARGON =
  /\b(CRDT|HLC|vector|ops?|envelope|packet|payload|AEAD|tamper|schema|malformed|rejected|bytes?)\b/i;
const DASH = /[\u2014\u2013]/;

const dir = join(import.meta.dir, '../src/components');
// The apps keep their own components. They are held to the same words.
const appsDir = join(import.meta.dir, '../../../apps');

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
    NATIVE_CODE_NOTE,
    ...Object.values(SHARE_WARNINGS).flat(),
    ...Object.values(JOIN_DOORS),
    ...Object.values(JOIN_DOOR_HINTS),
    nameCount('a'.repeat(30)).text,
    nameCount('').text,
    startBlockReason('', 'x'),
    startBlockReason('a'.repeat(30), 'x'),
    readJoinText('hello').ok
      ? ''
      : (readJoinText('hello') as { error: { text: string } }).error.text,
    pairErrorText(named('AlreadyInCircle') as never),
    pairErrorText(named('BadName') as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'BadLink' }) as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'UnsupportedVersion' }) as never),
    pairErrorText(Object.assign(new Error('x'), { code: 'Other' }) as never),
    ...WELCOME.lines,
    WELCOME.start,
    WELCOME.join,
    WELCOME.startHint,
    WELCOME.joinHint,
    WELCOME.alone,
    WELCOME.aloneHint,
    WELCOME.aloneFailed,
    LEAVE_DEMO.title,
    LEAVE_DEMO.body,
    LEAVE_DEMO.warn(0),
    LEAVE_DEMO.warn(7),
    LEAVE_DEMO.type,
    LEAVE_DEMO.go('start'),
    LEAVE_DEMO.go('join'),
    LEAVE_DEMO.cancel,
    LEAVE_DEMO.failed,
    ASK_LABEL,
    ANSWER_LABEL,
    OTHER_DIRECTION,
    MATCH_LINE,
    ...TABS.flatMap((t) => [t.label, t.hint]),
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

describe('plain words in app components', () => {
  const apps = readdirSync(appsDir).filter((a) => a !== 'landing');
  const files = apps.flatMap((a) => {
    const d = join(appsDir, a, 'src/lib/components');
    try {
      return readdirSync(d)
        .filter((f) => f.endsWith('.svelte'))
        .map((f) => join(d, f));
    } catch {
      return [];
    }
  });
  test('there are app components to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
  });
  for (const f of files) {
    test(f.slice(appsDir.length + 1), () => {
      for (const t of visibleText(readFileSync(f, 'utf8'))) {
        expect(t).not.toMatch(JARGON);
        expect(t).not.toMatch(DASH);
      }
    });
  }
});

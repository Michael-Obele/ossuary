import { describe, expect, test } from 'bun:test';
import {
  DAMAGED_TEXT,
  DEMO_ONLY,
  EMPTY_FILE,
  FAILURE,
  FILE_PROBLEM,
  FINISHED_SENDING,
  NOTHING_NEW,
  NO_PARTS,
  collectionLabel,
  devicesLabel,
  failureText,
  fileProblem,
  joinNames,
  resultText,
  summarize,
  syncedLabel
} from '../src/messages';
import { emptyReport } from '../src/sync-view';

const JARGON =
  /\b(CRDT|HLC|vector|ops?|envelope|packet|payload|AEAD|tamper|schema|malformed|rejected)\b/i;
const plain = (t: string) => {
  expect(t).not.toMatch(JARGON);
  expect(t).not.toMatch(/[\u2014\u2013]/);
};
const coded = (code: string) => Object.assign(new Error('x'), { code });
const report = (o: Partial<ReturnType<typeof emptyReport>> = {}) => ({ ...emptyReport(), ...o });
const NOW = 1_000_000_000_000;

describe('failure sentences', () => {
  const cases: [string, string, string][] = [
    ['WrongCircle', 'different circle', 'Check you are syncing'],
    ['UnsupportedVersion', 'newer version', 'Update the app on both devices'],
    ['Tampered', 'damaged', 'Try again from the start'],
    ['BadMagic', 'damaged', 'Try again from the start'],
    ['UnknownKind', 'damaged', 'Try again from the start'],
    ['UnexpectedPacket', 'wrong kind of code', 'one device asks'],
    ['Whatever', 'did not work', 'Try again from the start']
  ];
  for (const [code, what, todo] of cases) {
    test(code, () => {
      const t = failureText(coded(code));
      expect(t).toContain(what);
      expect(t).toContain('Nothing was changed');
      expect(t).toContain(todo);
      plain(t);
    });
  }
  test('an error with only a name falls back to the plain default', () => {
    expect(failureText(new Error('boom'))).toBe(FAILURE.Other);
  });
  test('every constant is plain', () => {
    for (const t of Object.values(FAILURE)) plain(t);
  });
});

describe('file and text problems', () => {
  test('each file error names the file and says what to do', () => {
    expect(fileProblem('a.ossuary', 'Truncated')).toBe(
      '"a.ossuary" looks cut short. Copy it again.'
    );
    expect(fileProblem('b.txt', 'BadMagic')).toBe('"b.txt" is not an Ossuary file.');
    expect(fileProblem('c', 'UnsupportedVersion')).toContain('newer version of the app');
    for (const t of Object.values(FILE_PROBLEM)) plain(t);
  });
  test('empty, damaged and no-parts sentences', () => {
    expect(EMPTY_FILE).toBe('That file has nothing in it.');
    expect(DAMAGED_TEXT).toContain('Copy it again');
    expect(NO_PARTS).toContain('Paste the whole message');
    expect(NO_PARTS).toContain('to the last dot');
    for (const t of [EMPTY_FILE, DAMAGED_TEXT, NO_PARTS]) plain(t);
  });
});

describe('summarize', () => {
  test('added and already here, per collection', () => {
    const s = summarize(
      report({ applied: 3, duplicate: 2, byCollection: { visits: 2, patients: 1, _device: 0 } })
    );
    expect(s.headline).toBe('Added 3 changes. 2 were already here.');
    expect(s.perCollection).toEqual(['patients: 1 added', 'visits: 2 added']);
    expect(s.problems).toEqual([]);
  });
  test('singular forms', () => {
    expect(summarize(report({ applied: 1, duplicate: 1 })).headline).toBe(
      'Added 1 change. 1 was already here.'
    );
  });
  test('nothing new', () => {
    expect(summarize(report({ duplicate: 4 })).headline).toBe(NOTHING_NEW);
    expect(summarize(report()).headline).toBe('No changes were added.');
  });
  test('clock drift names the device', () => {
    const names: Record<string, string> = { aaaa1111: "Ama's phone" };
    const s = summarize(
      report({
        rejected: { 'clock-drift': 2, schema: 0, malformed: 0 },
        driftDevices: ['aaaa1111']
      }),
      (id) => names[id]
    );
    expect(s.problems).toHaveLength(1);
    expect(s.problems[0]).toContain('2 changes were left out');
    expect(s.problems[0]).toContain("the date or time on Ama's phone is far off");
    expect(s.problems[0]).toContain("Set the right date and time on Ama's phone");
    plain(s.problems[0]);
  });
  test('clock drift with several or unknown devices', () => {
    const s = summarize(
      report({
        rejected: { 'clock-drift': 1, schema: 0, malformed: 0 },
        driftDevices: ['a', 'b', 'c']
      }),
      (id) => (id === 'a' ? 'Ama' : id === 'b' ? 'Kemi' : undefined)
    );
    expect(s.problems[0]).toContain('Ama, Kemi and another device');
    expect(s.problems[0]).toContain('1 change was left out');
  });
  test('unknown-only drift still names something', () => {
    const s = summarize(
      report({ rejected: { 'clock-drift': 1, schema: 0, malformed: 0 }, driftDevices: ['zz'] })
    );
    expect(s.problems[0]).toContain('on another device is far off');
  });
  test('schema and damaged changes get their own sentences', () => {
    const s = summarize(report({ rejected: { 'clock-drift': 0, schema: 2, malformed: 1 } }));
    expect(s.problems[0]).toBe(
      '2 changes were left out because this version of the app does not understand them. Update the app on both devices.'
    );
    expect(s.problems[1]).toBe('1 change was damaged and left out. Get the records again.');
    s.problems.forEach(plain);
    expect(
      summarize(report({ rejected: { 'clock-drift': 0, schema: 1, malformed: 0 } })).problems[0]
    ).toContain('understand it.');
  });
  test('resultText joins the headline and problems', () => {
    const t = resultText(
      report({ applied: 1, rejected: { 'clock-drift': 0, schema: 0, malformed: 1 } })
    );
    expect(t).toBe('Added 1 change. 1 change was damaged and left out. Get the records again.');
  });
  test('headline never uses jargon', () => {
    for (const r of [report(), report({ applied: 5, duplicate: 1 }), report({ duplicate: 1 })])
      plain(summarize(r).headline);
    plain(NOTHING_NEW);
    plain(FINISHED_SENDING);
  });
});

describe('small helpers', () => {
  test('collectionLabel hides bookkeeping names', () => {
    expect(collectionLabel('_device')).toBe('device details');
    expect(collectionLabel('sales')).toBe('sales');
  });
  test('joinNames', () => {
    expect(joinNames([])).toBe('another device');
    expect(joinNames(['A'])).toBe('A');
    expect(joinNames(['A', 'B'])).toBe('A and B');
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B and C');
  });
});

describe('status badge and demo words', () => {
  test('syncedLabel', () => {
    expect(syncedLabel(null, NOW)).toBe('Never synced');
    expect(syncedLabel(NOW - 5_000, NOW)).toBe('Last synced just now');
    expect(syncedLabel(NOW - 5 * 60_000, NOW)).toBe('Last synced 5 minutes ago');
    expect(syncedLabel(NOW - 3_600_000, NOW)).toBe('Last synced 1 hour ago');
  });
  test('devicesLabel and demo line', () => {
    expect(devicesLabel(1)).toBe('1 device');
    expect(devicesLabel(3)).toBe('3 devices');
    expect(DEMO_ONLY).toBe('Demo data only');
  });
});

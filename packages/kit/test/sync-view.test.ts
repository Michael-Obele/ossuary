import { describe, expect, test } from 'bun:test';
import { failureText } from '../src/messages';
import { packFile, smsText } from '@ossuary/transport';
import {
  budgetFor,
  chunkRows,
  fileShareMethod,
  importFiles,
  importFrame,
  importText,
  messagesLabel,
  nextState,
  textShareAvailable,
  type SyncEvent,
  type SyncState
} from '../src/sync-view';

const env = (n: number, fill = 1) => new Uint8Array(n).fill(fill);

describe('nextState', () => {
  test('the asking path', () => {
    let s: SyncState = 'idle';
    for (const [e, want] of [
      ['ask', 'showingRequest'],
      ['scan-answer', 'scanningResponse'],
      ['complete', 'done']
    ] as [SyncEvent, SyncState][]) {
      s = nextState(s, e);
      expect(s).toBe(want);
    }
  });
  test('the answering path and the other direction', () => {
    expect(nextState('idle', 'answer')).toBe('scanningRequest');
    expect(nextState('scanningRequest', 'got-request')).toBe('showingResponse');
    expect(nextState('showingResponse', 'complete')).toBe('done');
    expect(nextState('done', 'answer')).toBe('scanningRequest');
    expect(nextState('done', 'ask')).toBe('showingRequest');
  });
  test('fail and reset work from every working state; odd events change nothing', () => {
    for (const s of [
      'showingRequest',
      'scanningRequest',
      'showingResponse',
      'scanningResponse'
    ] as const) {
      expect(nextState(s, 'fail')).toBe('failed');
      expect(nextState(s, 'reset')).toBe('idle');
    }
    expect(nextState('failed', 'reset')).toBe('idle');
    expect(nextState('idle', 'complete')).toBe('idle');
    expect(nextState('failed', 'ask')).toBe('failed');
  });
});

describe('budgetFor', () => {
  test('each tab picks its own size', () => {
    expect(budgetFor('text', 'qr')).toBe(700);
    expect(budgetFor('file', 'qr')).toBe(65536);
    expect(budgetFor('camera', 'qr-small')).toBe(300);
    expect(budgetFor('camera', 'qr-large')).toBe(900);
  });
});

describe('share choice (fakes, no browser)', () => {
  const file = new File([env(3)], 'a.ossuary');
  test('shares when the browser can share files', () => {
    const nav = { canShare: () => true, share: async () => {} };
    expect(fileShareMethod(nav, [file])).toBe('share');
  });
  test('downloads when canShare says no, is missing, or throws', () => {
    expect(fileShareMethod({ canShare: () => false, share: async () => {} }, [file])).toBe(
      'download'
    );
    expect(fileShareMethod({ share: async () => {} }, [file])).toBe('download');
    expect(fileShareMethod({ canShare: () => true }, [file])).toBe('download');
    expect(fileShareMethod(undefined, [file])).toBe('download');
    const bad = {
      canShare: () => {
        throw new Error('x');
      },
      share: async () => {}
    };
    expect(fileShareMethod(bad, [file])).toBe('download');
  });
  test('the Android app uses its own saver, even when the browser could share', () => {
    const nav = { canShare: () => true, share: async () => {} };
    expect(fileShareMethod(nav, [file], true)).toBe('native');
    expect(fileShareMethod(undefined, [file], true)).toBe('native');
    expect(fileShareMethod(nav, [file], false)).toBe('share');
  });
  test('text share needs navigator.share', () => {
    expect(textShareAvailable({ share: async () => {} })).toBe(true);
    expect(textShareAvailable({})).toBe(false);
    expect(textShareAvailable(undefined)).toBe(false);
  });
});

describe('chunkRows', () => {
  test('counts text messages per part', () => {
    const rows = chunkRows([env(10), env(400, 7)]);
    expect(rows[0].messages).toBe(1);
    expect(rows[0].text).toBe(smsText(env(10)));
    expect(rows[1].messages).toBeGreaterThan(1);
    expect(rows[1].label).toContain('Part 2 of 2');
    expect(messagesLabel(1)).toBe('1 text message');
    expect(messagesLabel(3)).toBe('3 text messages');
  });
});

describe('imports', () => {
  test('several files are joined in order; a bad file is named and skipped', () => {
    const r = importFiles([
      { name: 'a.ossuary', bytes: packFile([env(2, 1)]) },
      { name: 'junk.txt', bytes: new Uint8Array([1, 2, 3, 4, 5, 6]) },
      { name: 'b.ossuary', bytes: packFile([env(2, 2), env(2, 3)]) }
    ]);
    expect(r.envelopes.map((e) => e[0])).toEqual([1, 2, 3]);
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0]).toContain('junk.txt');
  });
  test('a cut file says so', () => {
    const bytes = packFile([env(20)]);
    const r = importFiles([{ name: 'c.ossuary', bytes: bytes.slice(0, bytes.length - 3) }]);
    expect(r.envelopes).toEqual([]);
    expect(r.problems[0]).toContain('cut short');
  });
  test('a pasted thread with chatter gives every part', () => {
    const pasted = `hi there\n${smsText(env(5, 1))}\nok ${smsText(env(5, 2))} thanks`;
    const r = importText(pasted);
    expect(r.envelopes.map((e) => e[0])).toEqual([1, 2]);
    expect(importText('nothing here').problems[0]).toContain('No parts');
    expect(importText('OSS1.A.').problems[0]).toContain('damaged');
  });
  test('importFrame accepts only frames', () => {
    expect(importFrame('hello')).toBeUndefined();
    expect(importFrame('OS1:')).toBeUndefined();
  });
});

describe('failureText', () => {
  test('says nothing changed and what to do', () => {
    for (const code of [
      'WrongCircle',
      'UnsupportedVersion',
      'Tampered',
      'UnexpectedPacket',
      'other'
    ]) {
      const e = Object.assign(new Error('x'), { code });
      const t = failureText(e);
      expect(t).toContain('Nothing was changed');
      expect(t).not.toContain('\u2014');
    }
    expect(failureText(Object.assign(new Error('x'), { code: 'WrongCircle' }))).toContain(
      'different circle'
    );
  });
});

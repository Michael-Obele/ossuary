import { describe, expect, test } from 'bun:test';
import {
  BadLink,
  JOIN_CHANNEL_WARNINGS,
  UnsupportedLinkVersion,
  createCircle,
  joinCode,
  pairingLink
} from '@ossuary/core';
import {
  JOIN_DOORS,
  JOIN_DOOR_HINTS,
  SHARE_WARNINGS,
  defaultDeviceName,
  hasCamera,
  joinDoorOrder,
  lastSeenLabel,
  leaveAllowed,
  nameCount,
  pairErrorText,
  readJoinText,
  readTypedLines,
  startBlockReason
} from '../src/pair-view';

// A plain object keeps this test from loading the runes module.
const BadName = class extends Error {
  override name = 'BadName';
} as unknown as new () => never;

describe('leaveAllowed', () => {
  test('needs the exact circle name', () => {
    expect(leaveAllowed('Clinic', 'Clinic')).toBe(true);
    expect(leaveAllowed('clinic', 'Clinic')).toBe(false);
    expect(leaveAllowed('Clinic ', 'Clinic')).toBe(false);
    expect(leaveAllowed('', '')).toBe(false);
  });
});

describe('lastSeenLabel', () => {
  test('plain words by age', () => {
    const now = 10_000_000_000;
    expect(lastSeenLabel(undefined, now)).toBe('No changes seen yet');
    expect(lastSeenLabel(now - 5_000, now)).toBe('Just now');
    expect(lastSeenLabel(now - 60_000, now)).toBe('1 minute ago');
    expect(lastSeenLabel(now - 3 * 3_600_000, now)).toBe('3 hours ago');
    expect(lastSeenLabel(now - 2 * 86_400_000, now)).toBe('2 days ago');
    expect(lastSeenLabel(now + 5_000, now)).toBe('Just now');
  });
});

describe('pairErrorText and warning', () => {
  test('every error has a sentence and no dash', () => {
    for (const e of [new BadLink(), new UnsupportedLinkVersion()]) {
      expect(pairErrorText(e).length).toBeGreaterThan(10);
    }
    expect(pairErrorText(new BadName())).toBe('Use a shorter name. Up to 24 letters.');
    expect(pairErrorText(new BadName())).not.toMatch(/byte/i);
  });
});

const DASH = /[\u2013\u2014]/;
const circle = createCircle('Team visits', 'a1b2c3d4');

describe('nameCount', () => {
  test('counts letters left from UTF-8 bytes', () => {
    expect(nameCount('Team visits').text).toBe('13 of 24 letters left');
    expect(nameCount('').text).toBe('24 of 24 letters left');
    expect(nameCount('  Team  ').left).toBe(20);
    // Each of these letters takes two bytes.
    expect(nameCount('\u00e9'.repeat(12)).left).toBe(0);
  });
  test('over the limit says how many too many', () => {
    expect(nameCount('a'.repeat(25))).toMatchObject({ over: 1, text: '1 letter too many' });
    expect(nameCount('\u00e9'.repeat(13)).text).toBe('2 letters too many');
    expect(nameCount('a'.repeat(24)).over).toBe(0);
  });
});

describe('startBlockReason', () => {
  test('empty when both names fit', () => {
    expect(startBlockReason('Team visits', 'Chrome on Linux')).toBe('');
  });
  test('names the field and the amount', () => {
    expect(startBlockReason(' ', 'x')).toBe('Type a name for the circle to start.');
    expect(startBlockReason('x', '')).toBe('Type a name for the device to start.');
    expect(startBlockReason('a'.repeat(27), 'x')).toBe(
      'Shorten the circle name by 3 letters to start.'
    );
    expect(startBlockReason('x', 'a'.repeat(25))).toBe(
      'Shorten the device name by 1 letter to start.'
    );
  });
});

describe('defaultDeviceName', () => {
  const chromeLinux =
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
  test('the app is an Android phone', () => {
    expect(defaultDeviceName('anything', true)).toBe('Android phone');
  });
  test('a browser is named with its system', () => {
    expect(defaultDeviceName(chromeLinux)).toBe('Chrome on Linux');
    expect(
      defaultDeviceName('Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36')
    ).toBe('Chrome on Android');
    expect(defaultDeviceName('Mozilla/5.0 (Windows NT 10.0) Gecko/20100101 Firefox/130.0')).toBe(
      'Firefox on Windows'
    );
    expect(
      defaultDeviceName('Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36 Edg/130.0')
    ).toBe('Edge on Windows');
    expect(
      defaultDeviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/605.1')
    ).toBe('Safari on iPhone');
  });
  test('an unknown agent still gives a name that fits', () => {
    expect(defaultDeviceName('')).toBe('This device');
    expect(defaultDeviceName('curl/8')).toBe('This device');
    for (const ua of [chromeLinux, '', 'x']) expect(nameCount(defaultDeviceName(ua)).over).toBe(0);
  });
});

describe('join doors', () => {
  test('the door that will work comes first', () => {
    expect(joinDoorOrder(true)).toEqual(['scan', 'paste', 'type']);
    expect(joinDoorOrder(false)).toEqual(['paste', 'type', 'scan']);
  });
  test('every door has a name and a hint without dashes', () => {
    for (const d of ['scan', 'paste', 'type'] as const) {
      expect(JOIN_DOORS[d].length).toBeGreaterThan(3);
      expect(JOIN_DOOR_HINTS[d]).not.toMatch(DASH);
    }
  });
  test('hasCamera reads the listed inputs and never throws', async () => {
    const list = (kinds: string[]) => ({
      enumerateDevices: () => Promise.resolve(kinds.map((kind) => ({ kind })) as MediaDeviceInfo[])
    });
    expect(await hasCamera(list(['audioinput', 'videoinput']))).toBe(true);
    expect(await hasCamera(list(['audioinput']))).toBe(false);
    expect(await hasCamera(undefined)).toBe(false);
    expect(
      await hasCamera({
        enumerateDevices: () => Promise.reject(new Error('no'))
      })
    ).toBe(false);
  });
});

describe('channel warnings', () => {
  test('each door carries its own text and none has a dash', () => {
    expect(SHARE_WARNINGS.qr).toEqual([JOIN_CHANNEL_WARNINGS.inPerson]);
    expect(SHARE_WARNINGS.link[0]).toBe(JOIN_CHANNEL_WARNINGS.privateChat);
    expect(SHARE_WARNINGS.messages).toEqual([JOIN_CHANNEL_WARNINGS.sms]);
    expect(SHARE_WARNINGS.code[0]).toBe(JOIN_CHANNEL_WARNINGS.aloudOrPaper);
    expect(SHARE_WARNINGS.code).toContain(JOIN_CHANNEL_WARNINGS.sameChannel);
    for (const text of Object.values(JOIN_CHANNEL_WARNINGS)) expect(text).not.toMatch(DASH);
  });
});

describe('readJoinText', () => {
  const link = pairingLink(circle, 'https://visits.example');
  test('a full link, a bare fragment, a typed code and a message holding one all read', () => {
    const fragment = link.slice(link.indexOf('#') + 1);
    const code = joinCode(circle);
    for (const text of [
      link,
      fragment,
      `#${fragment}`,
      `Join us here: ${link} thanks`,
      code,
      code.toLowerCase().replaceAll('-', ' '),
      `Here you go\n${code}\nBye`
    ]) {
      const r = readJoinText(text);
      expect(r.ok, text).toBe(true);
      if (r.ok) expect(r.circle).toEqual(circle);
    }
  });
  test('text that is neither says so in plain words and never throws', () => {
    for (const text of ['', '   ', 'hello there', 'v9.AAAA', 'https://example.com']) {
      const r = readJoinText(text);
      expect(r.ok, text).toBe(false);
      if (!r.ok) {
        expect(r.error.text.length).toBeGreaterThan(10);
        expect(r.error.text).not.toMatch(DASH);
      }
    }
  });
});

describe('readTypedLines', () => {
  const lines = joinCode(circle).split('\n');
  test('right lines give the circle, empty rows are ignored', () => {
    const r = readTypedLines(['', ...lines, ' ']);
    expect(r.ok && r.circle).toEqual(circle);
  });
  test('one wrong character names its line', () => {
    for (let i = 0; i < lines.length; i++) {
      const bad = [...lines];
      // The first character after the version. The first line starts with the version, so use 2.
      const at = i === 0 ? 2 : 0;
      bad[i] = bad[i].slice(0, at) + (bad[i][at] === '2' ? '3' : '2') + bad[i].slice(at + 1);
      const r = readTypedLines(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.error.line).toBe(i + 1);
        expect(r.error.text).toBe(`Line ${i + 1} does not match. Check it again.`);
      }
    }
  });
  test('a missing line is not blamed on one line', () => {
    const r = readTypedLines(lines.slice(0, -1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.text).toMatch(/line is missing/);
  });
  test('a wrong first character points at line 1 and the version', () => {
    const r = readTypedLines(['9' + lines[0].slice(1), ...lines.slice(1)]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.text).toMatch(/^Line 1 must start with the number 1/);
  });
  test('nothing typed is not a code', () => {
    const r = readTypedLines(['', '']);
    expect(r.ok).toBe(false);
  });
});

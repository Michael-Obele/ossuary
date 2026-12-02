import { afterEach, describe, expect, test } from 'bun:test';
import { bareFragment, getNativeSaver, isNative, setNativeSaver } from '../src/native';

const g = globalThis as { Capacitor?: unknown };

afterEach(() => {
  delete g.Capacitor;
  setNativeSaver(undefined);
});

describe('isNative', () => {
  test('is false in a browser and when the shell says no', () => {
    expect(isNative()).toBe(false);
    g.Capacitor = { isNativePlatform: () => false };
    expect(isNative()).toBe(false);
    g.Capacitor = {};
    expect(isNative()).toBe(false);
  });
  test('is true only when Capacitor reports a native platform', () => {
    g.Capacitor = { isNativePlatform: () => true };
    expect(isNative()).toBe(true);
  });
  test('a throwing shell counts as not native', () => {
    g.Capacitor = {
      isNativePlatform: () => {
        throw new Error('x');
      }
    };
    expect(isNative()).toBe(false);
  });
});

describe('bareFragment', () => {
  test('keeps only the part after the hash', () => {
    expect(bareFragment('https://localhost/join#v1.abc_-')).toBe('v1.abc_-');
  });
  test('leaves text without a hash alone', () => {
    expect(bareFragment('v1.abc')).toBe('v1.abc');
  });
});

describe('native saver', () => {
  test('is stored and cleared', () => {
    const fn = async () => {};
    setNativeSaver(fn);
    expect(getNativeSaver()).toBe(fn);
    setNativeSaver(undefined);
    expect(getNativeSaver()).toBeUndefined();
  });
});

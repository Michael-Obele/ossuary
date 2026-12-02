import { describe, expect, test } from 'bun:test';
import { parseSecretsFile, validateSecrets } from './set-android-secrets';

const GOOD = `# comment
ANDROID_KEYSTORE_PASSWORD=correct-horse-1
ANDROID_KEY_PASSWORD=correct-horse-2
ANDROID_KEY_ALIAS=ossuary
KEYSTORE_FILE=android-release.jks
DNAME=CN=Ossuary, O=Ossuary, C=NG
`;

describe('set-android-secrets file checks', () => {
  test('a complete file has no problems and keeps DNAME spacing', () => {
    const values = parseSecretsFile(GOOD);
    expect(validateSecrets(values, false)).toEqual([]);
    expect(values.DNAME).toBe('CN=Ossuary, O=Ossuary, C=NG');
  });

  test('an empty value is refused and named', () => {
    const values = parseSecretsFile(
      GOOD.replace('ANDROID_KEY_PASSWORD=correct-horse-2', 'ANDROID_KEY_PASSWORD=')
    );
    expect(validateSecrets(values, false)).toEqual(['ANDROID_KEY_PASSWORD is empty.']);
  });

  test('a file tracked by git is refused', () => {
    const errors = validateSecrets(parseSecretsFile(GOOD), true);
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('tracked by git');
  });

  test('a short password is refused', () => {
    const values = parseSecretsFile(GOOD.replace('correct-horse-1', 'short7x'));
    expect(validateSecrets(values, false)).toEqual([
      'ANDROID_KEYSTORE_PASSWORD is shorter than 8 characters.'
    ]);
  });

  test('a password with a space or quote is refused, and the value is not shown', () => {
    const spaced = validateSecrets(
      parseSecretsFile(GOOD.replace('correct-horse-2', 'has space 99')),
      false
    );
    expect(spaced).toEqual(['ANDROID_KEY_PASSWORD has a space, quote, backslash or newline.']);
    const quoted = validateSecrets(
      parseSecretsFile(GOOD.replace('correct-horse-2', 'pass"word99')),
      false
    );
    expect(quoted.join(' ')).not.toContain('pass"word99');
    expect(quoted.length).toBe(1);
  });

  test('a missing key is reported with its name', () => {
    const values = parseSecretsFile(GOOD.replace('KEYSTORE_FILE=android-release.jks\n', ''));
    expect(validateSecrets(values, false)).toEqual(['KEYSTORE_FILE is empty.']);
  });
});

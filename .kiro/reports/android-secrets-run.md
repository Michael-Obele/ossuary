# Android signing secrets run

Run by the chat-8 worker. No secret values are recorded here.

## Results

- Dry run: `bun scripts/set-android-secrets.ts --dry-run`, exit code 0. Input file OK, gh signed in, repo reachable, four secrets listed as would-set.
- Real run: `bun scripts/set-android-secrets.ts`, exit code 0. The keystore was missing and was created. The four secrets were set.
- `gh secret list --repo Michael-Obele/ossuary` lists: ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD.

## Git checks

- `git check-ignore`: `android-secrets.txt` is ignored by `.gitignore` line 19. `android-release.jks` is ignored by `*.jks` on line 20.
- `git ls-files` shows no `android-secrets.txt`, `.jks`, `.keystore` or `.b64` file tracked.

## Owner reminder

Back up the keystore and its passwords outside the repo. The keystore is lost if it is deleted, and every future release signed with it depends on it.

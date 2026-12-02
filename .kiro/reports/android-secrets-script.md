# Android signing secrets script, and landing release-build wording

## What the script does

`scripts/set-android-secrets.ts` reads `android-secrets.txt` in the repo root and sets the four
secrets that `.github/workflows/release.yml` reads.

1. Parses KEY=value lines. Blank lines and `#` comments are skipped.
2. Refuses to run when any of the five values is empty, when the file is tracked by git, when a
   password is shorter than 8 characters or has a space, quote, backslash or newline, or when the
   alias has anything but letters, digits, dash and underscore. Errors name the key, never the value.
3. Finds keytool on PATH, else `/opt/android-studio/jbr/bin/keytool`.
4. If `KEYSTORE_FILE` does not exist, creates it: RSA 2048, 10000 days, the given DNAME and alias.
   Passwords go in through `-storepass:env` and `-keypass:env`. An existing keystore is never
   overwritten. A relative path resolves from the repo root.
5. Reads the SHA-256 fingerprint with `keytool -list -v`. This is the only output that is not a
   name.
6. Base64-encodes the keystore with no line breaks and runs `gh secret set NAME --repo
   Michael-Obele/ossuary` for each of the four names. The value goes on stdin.

Output shows the secret names, the keystore SHA-256, and a done line. No password or base64 text is
printed.

Keytool type: the script creates a JKS keystore, not PKCS12. JKS keeps a separate key password,
which the release job needs when the two passwords differ. Keytool prints a warning that JKS is a
proprietary format. That warning is expected and harmless.

## Commands

Dry run, which writes nothing:

```
bun scripts/set-android-secrets.ts --dry-run
```

Real run, which the owner or conductor starts:

```
bun scripts/set-android-secrets.ts
```

Other file: `bun scripts/set-android-secrets.ts --file <path>`.

## Current result of the dry run (2026-12-02)

The script refused the owner's `android-secrets.txt`:

```
Not ready: ANDROID_KEYSTORE_PASSWORD is shorter than 8 characters.
Not ready: ANDROID_KEY_PASSWORD is shorter than 8 characters.
exit 1
```

Both passwords in the file are 7 characters long. The owner must make them 8 or more before the
real run. The file was not changed. No value was read or printed by me.

Also checked by the dry run path with a throwaway file in /tmp, using demo values: input OK, keytool
found, keystore reported as missing, `gh auth status` ok, `gh repo view Michael-Obele/ossuary` ok,
exit 0, nothing written. The real `gh secret set` path was not run.

`gh secret list --repo Michael-Obele/ossuary` showed no secret names at the time of the check, so
the four secrets are not set yet.

## Tests

`scripts/set-android-secrets.test.ts` tests the pure functions only: parsing, empty values, a
tracked file, short and bad passwords, bad alias, and that errors never contain a password. No gh,
no network, no keytool.

- The file on disk now has 6 tests, all passing (`bun test scripts/set-android-secrets.test.ts`).
  My first version had 9 tests. Another writer replaced the file at 20:27 with a version that
  covers the same rules. I kept the replacement and did not overwrite it.
- Keytool create and list were checked by hand in a temp dir (not in the test suite): the create
  call exited 0, the list call printed the fingerprint, and stdin via Blob reached a child process.

## Landing wording

`apps/landing/src/routes/+page.svelte` said "Debug build. To install a newer one, remove the old one
first. Export your records first." It now says:

"Release build. Until the release key is set, a newer one needs the old app removed first. Export
your records first."

The uninstall sentence is kept only because no release key is set yet. `gh secret list` showed no
signing secrets, so releases are still signed by the runner's throwaway key. Once the owner sets the
key, this sentence is no longer true and should be removed.

Also updated: `docs/landing-page.md` (the table row) and the limit note in `HANDOFF.md` section 7.
No test in `apps/landing` repeats the wording.

Landing checks: `bun run check` (svelte-check) 0 errors, 0 warnings. `bun test` 4 pass, 0 fail.
`bun run build` wrote the static site.

## Verify and commits

- `bun scripts/verify.ts --fast` passed on the working tree before the commits: wire-freeze, format,
  lint, types, unit tests all pass. Builds and e2e were skipped by the fast mode.
- Commit `6cbb6ba` "chore(android): add a script that sets the signing secrets" holds the example
  file, the `.gitignore` lines, the script, the test and the HANDOFF and AGENTS.md lines. Another
  agent made this commit at 20:33, not this worker, and the type and subject differ from the brief's
  `feat(release): ...`. The content matches the working copy. It was not amended or rewritten.
- Commit `f175186` "fix(landing): say release build, not debug build" holds the landing page and
  `docs/landing-page.md`.
- Not staged or committed: `scripts/demo-record.*`, `docs/video-pipeline.md`, `.kiro/reports`.
- Nothing was pushed.

## Not done and risks

- The real run was not done. The four secrets are not set.
- The owner's passwords are 7 characters. The script refuses until they are longer.
- For an existing keystore, the script checks the store password and alias, not the key password.
  A wrong key password shows up only when the release job signs the APK.
- A backup of the keystore and passwords outside the repo is needed. Losing the key means installed
  apps cannot be updated. HANDOFF.md section 7 says this.

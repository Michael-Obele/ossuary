# Handoff: Android, desktop, and a UI rebuild

Written 2026-12-02 by the previous agent. Read `AGENTS.md` first, then `docs/protocol.md`.
This file is a work order, not steering. Do not copy it into `.kiro/steering/`.

---

## 0. How to work this file

1. Load `skill-ultrathink` before planning. Think through the whole task before touching files.
2. Use `skill-subagent-driven-development` for the build work. One subagent per unit of work,
   reviewed before moving on. Do not batch four tasks into one subagent.
3. Research with `mcp_tomoshi-mcp_tomoshi_discover` and `mcp_tomoshi-mcp_tomoshi_extract` before
   guessing at Capacitor or Tauri config. Both change between majors.
4. Debug on the real targets with the MCP tools named per section below. Do not assume a WebView
   behaves like Chrome desktop.
5. Before claiming anything is done, run the forge reviews in section 9, through the skills.

**Read this once, it changes how you call things.** The forge reviewers exist in two forms. In VS
Code they are subagents (`forge`, `forge-contract`, `forge-logic`, `forge-quality`, `forge-security`,
`forge-verify`). Kiro has no such agent roster, so **use the skill form instead**. Same checks, same
five pass structure, invoked with the `skill` tool:

| Want                               | Kiro call                  |
| ---------------------------------- | -------------------------- |
| Full review, dispatches everything | `skill-forge`              |
| Spec conformance                   | `skill-forge-contract`     |
| Correctness                        | `skill-forge-logic`        |
| Maintainability                    | `skill-forge-quality`      |
| Security                           | `skill-forge-security`     |
| Prove it runs                      | `skill-forge-verify`       |
| Gate checklist                     | `skill-forge-review-gates` |

Do not tell the owner an agent was run when a skill was run, and do not skip a review because the
agent is unavailable. The skill is the review.

Rules from `AGENTS.md` that still apply and are not negotiable:

- Do not commit, push, or deploy unless the owner asks.
- Keep `.kiro/` tracked. Do not add it to `.gitignore`.
- SvelteKit 3: no `svelte.config.js`. Imports use `#lib`, not `$lib`. TypeScript stays `^6.0.3`.
- `packages/core/src/wire.ts` is frozen and a hook guards it. A wire change is a protocol change.
- Per app shadcn-svelte lives in `apps/*/src/lib/components/ui`. Never run `shadcn-svelte init`.
- Demo data only. No real personal data anywhere.
- Plain words in docs and UI. No em dashes. Short comments that say why.

---

## 1. Decisions already made

The owner settled the platform question. Do not reopen it.

| Target            | Verdict                         | Why                                                                     |
| ----------------- | ------------------------------- | ----------------------------------------------------------------------- |
| Web (static PWA)  | Keep, it is the reference build | Already works, proves merges without native noise                       |
| Android           | Capacitor only                  | Capacitor does the mobile WebView well, one Gradle build                |
| Desktop           | Tauri only                      | Tauri does real file paths well, which is what the file transport needs |
| iOS               | Dropped                         | Owner does not care, and no Mac is available                            |
| Tauri Android     | Dropped                         | Needs Rust plus NDK, buys nothing over Capacitor                        |
| Capacitor desktop | Dropped                         | Its desktop story is weaker than Tauri's                                |

Stated principle, in the owner's words: use each tool for what it is good at.

Delivery, also decided by the owner:

| Channel | What ships                                                                        |
| ------- | --------------------------------------------------------------------------------- |
| Web     | A static PWA. People visit it in the browser. It is not a route to the app stores |
| Android | The APK only. Do not keep a PWA install prompt inside the native shell            |
| Desktop | A Tauri bundle, attached to the same release as the APK                           |

**Build priority: the APK comes first.** If only one artifact lands today, it is the Android app.
Desktop Tauri is second. Do not let desktop work eat the Android budget.

---

## 2. Machine state, verified 2026-12-02

Do not spend time installing what is already here.

| Thing             | Status                                                              |
| ----------------- | ------------------------------------------------------------------- |
| Node              | v26.14.0                                                            |
| Bun               | 1.4.5                                                               |
| Java              | OpenJDK 21.0.10, at `/opt/android-studio/jbr/bin/java`              |
| `ANDROID_HOME`    | `/home/node/Android/Sdk`                                            |
| Android platforms | `android-35`, `android-36`, `android-36.1`                          |
| Build tools       | `34.0.0`, `35.0.0`, `36.0.0`, `36.1.0`, `37.0.0`                    |
| adb               | present                                                             |
| Gradle on PATH    | missing, and it does not matter, Capacitor uses the project wrapper |
| Rust              | 1.97.1, at `~/.cargo/bin`                                           |
| `webkit2gtk-4.1`  | 2.52.6                                                              |
| `gtk+-3.0`        | 3.24.41                                                             |
| `librsvg-2.0`     | 2.58.0                                                              |
| AVD               | named `ikoro`                                                       |
| Capacitor CLI     | not installed yet                                                   |
| Tauri CLI         | not installed yet                                                   |

**A real phone is attached and authorised:**

```
57041FDCQ006HS  device  usb:3-2  product:mustang  model:Pixel_10_Pro_XL
```

That phone is the camera test rig. Use it, not the AVD, for anything involving the QR scanner.
The AVD has a fake webcam and cannot prove the two device loop.

---

## 3. What actually blocks the builds

These are the only code changes required before either native build is honest. Everything else is
config and scaffolding.

```mermaid
flowchart TD
  A["service worker registration"] --> A1["must be skipped natively"]
  B["withPwa in vite.config.ts"] --> B1["must be off for native builds"]
  C["fileShareMethod returns share or download"] --> C1["needs a native save branch"]
  D["PairScreen origin prop"] --> D1["native origin is not camera openable"]
  A1 --> OK["native build is honest"]
  B1 --> OK
  C1 --> OK
  D1 --> OK
```

### 3.1 Service worker

`apps/visits/src/routes/+layout.svelte` and `apps/tally/src/routes/+layout.svelte` both call
`navigator.serviceWorker.register('/sw.js', { scope: '/' })`, guarded only by `import.meta.env.DEV`.
In a native shell the worker cannot install, the call fails, and the existing `.catch(() => {})`
hides it. Add an explicit native check so the failure is not silent by accident.

### 3.2 PWA plugin

`apps/*/vite.config.ts` wraps the config in `withPwa(...)`. Native builds should not ship a worker
or a precache manifest. Either drop the plugin for native builds or ignore the artefacts.

### 3.3 File transport

`packages/kit/src/sync-view.ts` has `fileShareMethod(...)` returning `'share'` or `'download'`.
Android WebView has no `navigator.share` for files, and `<a download>` inside a WebView is not a
real save. Add a third branch. Capacitor: `@capacitor/share` for files, or `@capacitor/filesystem`
to write into a real folder. Tauri: dialog plus fs, which is the best of the three.

### 3.4 Pairing QR

`packages/core/src/circle.ts` builds `<origin>/join#v1.<payload>`. On Android the Capacitor origin is
`https://localhost` (scheme configurable, and non `http`/`https` schemes break path based routing),
and on Tauri it is `http://tauri.localhost` or `https://tauri.localhost`. Neither is openable by a
stranger's phone camera.

**Decided.** `parsePairingLink` already accepts a bare `v1.<payload>` fragment, and that is what the
native builds show, because a native origin cannot be opened by someone else's camera. The full
`<origin>/join#v1.` URL stays on web, where it still works as an ordinary link. Say plainly on the
pairing screen that the QR is app only. App links are not needed and are out of scope.

---

## 4. Task A: Capacitor Android (do this first)

Target app: `apps/visits`. Do not start `apps/tally` until `visits` installs and runs on the phone.

- [ ] A1. Install `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/share`,
      `@capacitor/filesystem` at the app level, not the repo root.
- [ ] A2. Add `capacitor.config.ts` to `apps/visits`. `webDir` must point at the app's static build
      output. Confirm the actual folder after `bun run --filter visits build` before writing it.
      Do not guess.
- [ ] A3. Apply the four blockers in section 3. Keep each change small and behind a helper such as
      `isNative()`, so web behaviour is untouched.
- [ ] A4. `bun run --filter visits build:native`, then `bunx cap sync android`, then build the debug APK
      with the generated Gradle wrapper.
- [ ] A5. Install on `57041FDCQ006HS` and smoke test: first launch, create a circle, add a patient,
      kill the app, reopen, confirm the patient is still there.
- [ ] A6. Test the camera path on the phone. Pair two installs if a second device can be found,
      otherwise pair the phone against the web build in a desktop browser.
- [ ] A7. Record the exact commands that worked in `.kiro/progress.md`.
- [ ] A8. Repeat A1 to A6 for `apps/tally`, which the owner has approved. Do it second, and only
      once `visits` is green. Tally is a second APK attached to the same release, not a second
      build system.

Notes:

- First Gradle run downloads a lot. Start it before doing anything else and let it run in the
  background while you work on Tauri.
- Use `adb reverse tcp:5181 tcp:5181` if you want the dev server on the phone instead of a
  bundled build. Faster loop, but it does not prove the bundled APK.
- Device automation: `mcp_effing-use-mo_mobile_act`, `mcp_effing-use-mo_mobile_observe`,
  `mcp_effing-use-mo_mobile_extract`. Observe before acting, take a delta snapshot after.
  Use `mcp_effing-use-mo_mobile_extract` with `kind=har` if you need to see what the WebView
  fetched at startup.

Acceptance: the debug APK installs, launches, persists data across a cold start, and the camera
opens without a permission crash. Nothing more is required today.

---

## 5. Task B: Tauri desktop (second)

Target app: `apps/visits` again. Same code, different shell.

- [ ] B1. Install `@tauri-apps/cli` and `@tauri-apps/api` at the app level.
- [ ] B2. Create `src-tauri`. `frontendDist` points at the static build. `identifier` must be set
      to something real, the default `com.tauri.dev` is rejected by `tauri build`.
- [ ] B3. Wire the file transport through dialog plus fs. This is the one place desktop is strictly
      better than web, so do it properly: a real save dialog, a real path, a real read back.
- [ ] B4. `cargo build` first run is slow. Start it early.
- [ ] B5. Launch the app and smoke test the same path as A5, plus save and reopen an `.ossuary`
      file.
- [ ] B6. Debugging tools: `mcp_mcp-server-ta_driver_session` to attach to the running app, then
      `mcp_mcp-server-ta_webview_dom_snapshot`, `mcp_mcp-server-ta_webview_screenshot`,
      `mcp_mcp-server-ta_webview_execute_js`, `mcp_mcp-server-ta_ipc_get_backend_state`,
      `mcp_mcp-server-ta_read_logs`. `mcp_mcp-server-ta_get_setup_instructions` first if the
      session will not attach.
- [ ] B7. Note in the report that Tauri has no barcode scanner plugin on desktop. Desktop camera
      must go through `getUserMedia` plus the existing `barcode-detector` ponyfill, which
      `packages/kit/src/scanner.ts` already does. Do not add a native plugin for it.

Acceptance: the window opens, data persists, one file can be saved and loaded back through real
paths, and the console has no unhandled errors at startup.

---

## 6. Task C: the UI rebuild (the reason this handoff exists)

The owner is clear: **the current UI is not good enough.** The previous agent built it to work, not
to look right. That is your main job. Treat the native work above as the constraint, not the goal.

### 6.1 What to preserve

The design system already has a spine. Do not throw it away and do not invent a second one.

- Theme tokens live in `apps/*/src/lib/layout.css`: the token block plus `@theme inline` mappings.
- `packages/kit/src/components/` uses plain Tailwind classes against those tokens. No shadcn
  imports in the kit, on purpose. Keep that rule, it keeps the library portable.
- shadcn-svelte components live per app in `apps/*/src/lib/components/ui`. Both apps already have
  `badge`, `button`, `card`, `checkbox`, `dialog`, `input`, `label`, `progress`, `separator`,
  `sonner`, `switch`, `tabs`, `textarea`.
- `docs/ux.md` has the screens and the finish rules. Read it before proposing anything.
- Money is integer kobo. Text limits are UTF-8 bytes. Do not break a schema to make a layout nicer.

### 6.2 Tools for the UI work

Add and fix components through the shadcn-svelte MCP, never by hand-rolling markup that the CLI
would generate:

- `mcp_shadcn_svelte_shadcn-svelte-list` to see what exists, grouped by category.
- `mcp_shadcn_svelte_shadcn-svelte-search` to find a component by intent.
- `mcp_shadcn_svelte_shadcn-svelte-get` to read the docs and the install command for one component.
- `mcp_shadcn_svelte_shadcn-svelte-icons` for icon names. It has over 1600 real Lucide icons, so
  stop inventing icon names.
- `mcp_shadcn_svelte_bits-ui-get` when a shadcn component needs the primitive underneath. It takes
  canonical names, PascalCase names, or a Bits UI URL.

Component install goes into the app's own `ui` folder. Never into `packages/kit`.

### 6.3 How to review the UI

- Load `skill-ui-ux-pro-max` for the design pass: hierarchy, spacing, type scale, states, motion.
- Load `skill-discretion` for the judgement pass: what to leave alone, what not to add, when a
  screen is finished rather than merely decorated.
- Load `skill-better-ui` if optical alignment, radius, or icon sizing is the specific complaint.
- Load `skill-accessibility` (or `skill-fixing-accessibility`) before shipping any new screen.
  `e2e/contrast.spec.ts` and `e2e/a11y-names.spec.ts` already exist and will catch regressions.
- Load `skill-mobile-product-page-ui` only for the record detail screens, not the whole app.

### 6.4 Scope discipline for the UI

Do not redesign by deleting. The two apps share most screens through `packages/kit`, so a change
there lands in both. Prefer, in this order:

1. Token and spacing fixes in `layout.css`.
2. One component at a time inside `packages/kit/src/components`.
3. App specific polish in `apps/*/src/lib/components`.
4. New shadcn components only when an existing one genuinely does not fit.

Every UI claim needs evidence. A screenshot at a fixed viewport, a contrast test run, or a
Playwright spec. "Looks better" is not evidence.

---

## 7. Release and versioning

GitHub Actions owns the release, using `googleapis/release-please`. Nothing is published by hand.
This section is the whole spec. Build it, test it, and report what actually happened.

### 7.1 Bump rules, as the owner stated them

Every commit is a patch. Only a commit with `!` is a minor. Nothing is ever a major.

That is not release-please's default, so the config has to say so twice:

| Config key                        | What it does                                                       | Why it is needed                 |
| --------------------------------- | ------------------------------------------------------------------ | -------------------------------- |
| `bump-patch-for-minor-pre-major`  | `feat:` bumps patch instead of minor, while version is below 1.0.0 | Makes `feat:` a patch            |
| `bump-minor-pre-major`            | `!` bumps minor instead of major, while version is below 1.0.0     | Makes `!` a minor, never a major |
| `include-component-in-tag: false` | Tags read `v0.0.2`, not `ossuary-v0.0.2`                           | Single root package              |

Resulting behaviour, which is the part to verify:

| Commit                      | Version outcome                              |
| --------------------------- | -------------------------------------------- |
| `fix: ...`                  | patch                                        |
| `feat: ...`                 | patch, from `bump-patch-for-minor-pre-major` |
| `feat!: ...`, any `!` type  | minor, from `bump-minor-pre-major`           |
| a `BREAKING CHANGE:` footer | minor, same reason                           |
| anything at all             | never major                                  |

Both rules only hold while the version is `0.x`. Staying on `0.x` is what the owner wants, so never
hand-set `1.0.0`. Once the version is `1.0.0` or above, the next `!` becomes a major. If a major
release is ever wanted, that is an owner decision, not a side effect of a commit.

### 7.2 Files to create

`release-please-config.json`, manifest mode, one package at the repo root:

```json
{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "release-type": "simple",
  "bump-minor-pre-major": true,
  "bump-patch-for-minor-pre-major": true,
  "include-component-in-tag": false,
  "packages": {
    ".": { "package-name": "ossuary" }
  }
}
```

`simple` is deliberate. It tracks `version.txt` and `CHANGELOG.md` and leaves the workspace
`package.json` versions alone, which is right for a private monorepo whose deliverable is an
artifact rather than an npm package.

Also create `.release-please-manifest.json` containing `{ ".": "0.0.0" }`, and `version.txt`
containing `0.0.0`. Those two start the series, so the first release is a patch, not a minor.

`.github/workflows/ci.yml` is the gate. Run the same command as local. Do not invent a parallel
pipeline that drifts from `scripts/verify.ts`.

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.4.5 }
      - run: bun install --frozen-lockfile
      - run: bunx playwright install --with-deps chromium
      - run: bun run verify
```

`.github/workflows/release.yml` runs release-please, then a second job that only runs when a
release was actually created:

```yaml
name: Release
on:
  push:
    branches: [main]
permissions:
  contents: write
  pull-requests: write
jobs:
  release-please:
    runs-on: ubuntu-latest
    outputs:
      released: ${{ steps.release.outputs.release_created }}
      tag: ${{ steps.release.outputs.tag_name }}
      version: ${{ steps.release.outputs.version }}
    steps:
      - uses: googleapis/release-please-action@v4
        id: release
        with:
          config-file: release-please-config.json
          manifest-file: .release-please-manifest.json
```

The artifact job builds `visits` and `tally`, zips the static builds, and uploads them with
`gh release upload "$TAG" ... --clobber` using `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`. Prefer `gh`
over a third party upload action. Fewer things to trust.

**The APK job.** Capacitor is installed and both apps have an `android` folder, so the job is real.
It is in `.github/workflows/release.yml` and runs once per app (a matrix over `visits` and `tally`).
The git-ignored `app/src/main/assets/public` folder is empty on a clean runner, so the job has to
build the web app and copy it in before Gradle runs. Steps, per app:

1. Gate on `apps/<app>/android/gradlew`, written as a step output. actionlint rejects `hashFiles`
   in a job-level `if`, so every later step carries `if: steps.gate.outputs.present == 'true'`.
2. `bun run --filter <app> build:native`. This is `vite build --mode native`, with no service
   worker in the APK.
3. `bunx cap sync android` with the app folder as the working directory. The Capacitor CLI needs
   Node 24, so the job runs `actions/setup-node@v4` with `24`.
4. `./gradlew assembleRelease` with `working-directory: apps/<app>/android`, after
   `actions/setup-java@v4` with Temurin 21. The release is not debuggable and has backup off
   (`allowBackup="false"` in the manifest).
5. Fail if the APK has no web app: list it with `unzip -l` and look for `assets/public/index.html`.
   Capture the listing first and grep that, because `grep -q` on a pipe under `pipefail` can fail the
   step with SIGPIPE even when the file is there.
6. Upload with `gh release upload "$TAG" <app>.apk <app>-<version>.apk --clobber`. The two
   files are the same bytes. The stable name keeps `releases/latest/download/<app>.apk` working
   (the landing page links to it). The versioned name is the record.

Signing. The build reads four repository secrets. Add them under Settings, Secrets and variables,
Actions. Names only, never paste values into the repo or a log:

- `ANDROID_KEYSTORE_BASE64`: the keystore file, base64 encoded (`base64 -w0 release.keystore`).
- `ANDROID_KEYSTORE_PASSWORD`: the keystore password.
- `ANDROID_KEY_ALIAS`: the key alias inside the keystore.
- `ANDROID_KEY_PASSWORD`: the key password.

Keep the keystore file and its passwords somewhere safe. Losing them means no future release can
update an install made with the old key. Without `ANDROID_KEYSTORE_BASE64` the job signs with the
debug key and logs a warning.

To set the secrets from this machine:

1. Copy `scripts/android-secrets.example.txt` to `android-secrets.txt` in the repo root.
2. Fill in the two passwords. Keep the alias, file name and DNAME lines or change them.
3. Run `bun scripts/set-android-secrets.ts --dry-run`. It checks the file and keystore and writes nothing.
4. Run `bun scripts/set-android-secrets.ts`. It creates the keystore if missing and sets the four secrets.

The file `android-secrets.txt` is git-ignored. Do not commit it. Back up the keystore file and the
passwords somewhere safe, outside this repo. If the key is lost, installed apps can no longer be updated.

Three limits, all written on the landing page:

- The newest release is a draft until the `publish` job runs. That job runs after both the web and
  APK jobs succeed. If either fails, the release stays a draft and the landing page's direct links
  keep pointing at the previous release. The page still shows an "All downloads" link.
- Without the keystore secret, the APK is signed with the runner's debug key. A later release
  with a different key cannot install over it. The user has to remove the old app first, which
  deletes its records. The landing page says "Release build" and tells people to remove the old
  app first, until the release key is set.
- Draft releases: release-please creates the release as a draft (`draft: true`) and sets
  `force-tag-creation: true`. Without that flag GitHub makes no tag for a draft, and release-please
  cannot find the previous release on the next run. The `publish` job runs `gh release edit --draft=false`
  once both APKs are attached, which closes the 404 window for `releases/latest/download/`.

This job cannot run locally. It was checked with `actionlint` and by running steps 2 to 4 by hand
for Visits. Nothing here claims it has run on GitHub.

### 7.3 How to prove the bump rules work

Do this, and report the version release-please actually proposed at each step. Do not claim it
works because the JSON looks right.

1. Merge the release plumbing. The first release PR should propose `v0.0.1`, a patch, even though
   the history already holds `feat:` commits. If it proposes `0.1.0`, the patch rule is wrong.
2. Merge that release PR. Confirm the tag is `v0.0.1` and that a GitHub release exists.
3. Land one `fix:` or `feat:` commit on main. The next release PR must propose `v0.0.2`. If it
   proposes `0.1.0`, `bump-patch-for-minor-pre-major` is not being applied.
4. Land one commit with `!`, for example `feat(ci)!: rename the release assets`. The open release PR
   must move to `v0.1.0`. If it proposes `1.0.0`, `bump-minor-pre-major` is not being applied.
5. Merge that release PR.

Confirm the CI gate ran green on every one of those merges. A release with a red gate is worse than
no release.

### 7.4 Things that will bite

- release-please only reacts to `feat`, `fix` and `deps` by default. A `chore:` or `docs:` commit
  will not open a release PR. That is expected, not a bug.
- Squash merges only. Merge commits confuse the changelog, and the owner wants clean patch history.
- `.github/workflows/*.yml` must pass `prettier --check`, because `verify` runs Prettier over the
  whole repo. Format before pushing.
- `bun install --frozen-lockfile` fails when `bun.lock` drifts from the manifests. Commit the
  lockfile with the change that caused it.
- The release workflow needs both `contents: write` and `pull-requests: write`. Without them it
  fails with a permissions error that reads like a configuration error.

---

## 8. Definition of done for today

```mermaid
flowchart LR
  A["web build still passes"] --> E["done"]
  B["debug APK installs on the phone"] --> E
  C["APK persists data across cold start"] --> E
  D["nothing committed without asking"] --> E
```

- [ ] `bun scripts/verify.ts --fast` passes.
- [ ] `bun test packages tools scripts` passes.
- [ ] `bunx playwright test` passes at the repo root.
- [ ] APK on `57041FDCQ006HS`, launched, used, cold started, data still there.
- [ ] If Tauri landed: window opens, one file round trips.
- [ ] UI changes are backed by screenshots or tests.
- [ ] `.kiro/progress.md` updated with what was actually done and what was skipped.
- [ ] Nothing committed, pushed, or deployed beyond what the owner asked for. The release
      bootstrap in section 7 is asked for and authorised.

If time runs out, the APK wins. Write down what you skipped instead of half finishing both.

---

## 9. Reviews before you call it done

**Kiro cannot spawn the VS Code forge agents.** Use the skill form, listed in the second column.
Both run the same five explicit passes and both are read only. Run them after the work, fix what
they find, then run `skill-forge-verify` again.

| Agent form, VS Code only | Skill form, use this in Kiro | Ask it                                                                     |
| ------------------------ | ---------------------------- | -------------------------------------------------------------------------- |
| `forge`                  | `skill-forge`                | Full review of the diff, sizes it and dispatches the rest                  |
| `forge-contract`         | `skill-forge-contract`       | Does the change match this handoff and `docs/ux.md`, or did scope creep in |
| `forge-logic`            | `skill-forge-logic`          | Correctness of the native branches, error paths, persistence edges         |
| `forge-security`         | `skill-forge-security`       | IPC surface, file paths, permissions, anything a WebView can abuse         |
| `forge-quality`          | `skill-forge-quality`        | Dead code, duplication, stale comments, convention breaks                  |
| `forge-verify`           | `skill-forge-verify`         | Actually build and run the thing, report commands and exit codes           |
| none                     | `skill-forge-review-gates`   | The gate checklist on its own, useful when only one thing changed          |

Do not skip `skill-forge-security` on the Tauri work. Capabilities and fs scopes are the easy place
to hand a WebView more than it needs.

---

## 10. Reference: files that matter

| File                                 | Why                                                                |
| ------------------------------------ | ------------------------------------------------------------------ |
| `packages/core/src/wire.ts`          | Frozen constants. Protocol change means a real decision            |
| `packages/core/src/replica.ts`       | Merge rule, `wins()`, `apply`, `rebuild`                           |
| `packages/core/src/store.ts`         | `StoragePort`, the seam that keeps core platform free              |
| `packages/core/src/circle.ts`        | `pairingLink`, `parsePairingLink`, bare fragment support           |
| `packages/kit/src/idb-store.ts`      | svelte-idb adapter. Compound `byDevSeq` index, schema version 2    |
| `packages/kit/src/ossuary.svelte.ts` | The store the screens talk to, `WatchedStore` live updates         |
| `packages/kit/src/scanner.ts`        | `ScanEnv`, the camera seam. Inject a source, do not fork the logic |
| `packages/kit/src/sync-view.ts`      | `fileShareMethod`, the share or download decision                  |
| `apps/*/vite.config.ts`              | `withPwa`, `adapter-static`, fixed ports 5181 and 5182             |
| `apps/*/src/routes/+layout.svelte`   | Service worker registration, app shell                             |
| `docs/ux.md`                         | Screens and finish rules                                           |
| `.kiro/steering/*.md`                | Invariants, structure, tech, working rules                         |

## 11. Answers from the owner

All four are settled. Do not reopen them.

| #   | Question                                  | Answer                                                                                    |
| --- | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | Where does the APK go?                    | A GitHub release, published by the workflow in section 7                                  |
| 2   | PWA install path in the native build?     | No. The APK is the whole Android delivery. The PWA stays only for people who visit on web |
| 3   | Pairing QR app only in native builds?     | Yes. The URL is web only, because a native origin cannot be opened by a camera            |
| 4   | Does `apps/tally` get the same treatment? | Yes, second, after `visits` is green                                                      |

On versioning, in the owner's words: every commit is a patch, `!` is a minor, never a major. The
mechanics are in section 7.

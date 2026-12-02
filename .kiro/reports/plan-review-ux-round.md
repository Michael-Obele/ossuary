# Plan review: UX round (join code, icons, landing app, kit screens, UI rounds)

Read only. No code changed, nothing committed. Date 2026-12-02.

Read: `docs/ux-brief.md` (all of 5 to 11, plus 8 to 10), `docs/landing-page.md`, `HANDOFF.md` section 7, `AGENTS.md`, `docs/protocol.md` section 7, `packages/core/src/circle.ts`, `packages/core/src/wire.ts`, `.github/workflows/release.yml`, `ci.yml`, `scripts/verify.ts`, `scripts/check-repo.ts`, `scripts/make-icons.ts`, `playwright.config.ts`, the five `e2e/*.spec.ts`, `packages/kit/test/plain-words.test.ts`, `.kiro/steering/*`.

## Short answers to the questions

| Question | Answer |
| --- | --- |
| Is the typed code design sound? | Yes on the maths. I re-ran the sample: all six check characters are right. Mod 37 catches every single wrong character and every swap of two different characters on a 16 character line (31 and 32 are coprime to 37, and 32 has order 36 mod 37, so no two positions on a line collide). Six gaps remain: see H3. |
| Is "no wire change" true? | Bytes on the wire: yes. Rule and file: no. See H2. |
| Do B and C collide? | Yes, on `scripts/make-icons.ts`, and C and D collide on `package.json` and `bun.lock`. See H4, H5. |
| Does the landing page need URLs that do not exist? | Yes. No Netlify URL is written anywhere in the repo, there is no git tag and no release. See H6. |
| Does `release.yml` with stable names match HANDOFF 7? | No. The APK job as written ships an empty app. See B2. |
| What breaks in e2e? | Three of the five specs, by label, id and URL. See B1. `contrast.spec.ts` and `a11y-names.spec.ts` mostly survive but have blind spots. See M5, M6. |
| Does the plan break AGENTS.md or steering? | Yes, four ways: ports (M4), the plain-words test (M3), dash and `on:` scans over generated code (M7), `ssr = false` (M8). |

## Blockers

### B1. Plan D says "the two-device e2e still passes". It cannot, and nobody owns the spec edits.

Rests on `e2e/two-devices.spec.ts`, `e2e/two-devices-tally.spec.ts`, `e2e/offline.spec.ts`, and `docs/ux-brief.md` section 11.

The specs click exact strings and ids that the brief removes or moves:

| Spec line (all three files) | Hard-coded | Brief task that breaks it |
| --- | --- | --- |
| `two-devices.spec.ts:86,108`, tally spec same | button "Ask for updates" | T7 removes the words (its own acceptance says so) |
| `two-devices.spec.ts:91,113`, tally spec same | button "Answer a request" | T7 |
| `two-devices.spec.ts:73`, `offline.spec.ts:86` | `#pair-link` input is readable right after "Start this circle" | 6.1 step 3 says the success screen shows "Add another device", "Not the QR yet". The link is gone until a second click. T3, T6 |
| `two-devices.spec.ts:80` | after "Join this circle" the URL is exactly `${base}/` | T1 makes it end in `/sync` |
| `two-devices.spec.ts:99,121` | heading level 2 "All done" | T12 replaces the summary with the success card, and after pass one it must not show the match line |
| `two-devices.spec.ts:69`, `offline.spec.ts:82` | on `/circle`, button "Start a circle" then `#circle-name` | T2 and T10 change the start flow and prefill the names |
| all | `section[aria-label="Send as text"] li p.font-mono`, `#exchange-paste`, "Use this text", "Bring in the answer" | T7, T8 (default tab becomes Text, "Text" tab click may toggle) |

Also `packages/kit/test/messages.test.ts` references the old words.

Change:
- Say in each kit task that it owns the matching e2e edits in the same change, and that the check is "the three flow specs pass after edit", not "still pass".
- Make the first D worker extract the flow into one helper (`e2e/support/flow.ts`: `startCircle`, `joinByLink`, `getRecords`, `sendRecords`). Then T1, T3, T7, T12 each change one place.
- Do this helper work before any copy changes. Never loosen the console, origin or cookie assertions already in those specs.

### B2. `release.yml` builds an APK with no web app inside it, for Visits only. Stable names on top of that publish a broken file.

Rests on `.github/workflows/release.yml` lines 53 to 82, `apps/visits/android/.gitignore` line 95 (`app/src/main/assets/public` ignored), `apps/visits/package.json` (`build:native`), `apps/visits/capacitor.config.ts` comment, `HANDOFF.md` A4 and A8.

Facts:
1. The `apk` job runs `bun install` then `./gradlew assembleDebug`. It never runs `vite build --mode native` and never `bunx cap sync android`. `assets/public` is ignored by git, so on a clean runner it does not exist. The APK is a shell with no UI.
2. Only `apps/visits/android` is built and gated. `apps/tally/android` is committed (53 files) and was run on the phone, but has no job. The plan's `tally.apk` has no producer.
3. HANDOFF A4 says `bun run --filter visits build`. The Capacitor config says `build:native` (no service worker in the APK). They disagree. The config comment is the newer fact.
4. A debug APK is signed with the runner's throwaway `~/.android/debug.keystore`. Each release is signed by a different key, so Android refuses to update over the previous one. The user must uninstall, and uninstalling a local-first app deletes the data. Not a blocker for the hackathon demo, but the landing page must not promise updates.
5. HANDOFF 7.2 names the asset `visits-<version>-debug.apk`. C changes that, so HANDOFF section 7, `docs/landing-page.md` section 5 and the "Attach it as" line must change in the same item.

Change for C:
- Per app: `bun run --filter <app> build:native`, then `bunx cap sync android` (working directory the app folder), then `./gradlew assembleDebug`.
- Matrix the job over `visits` and `tally`. Gate each on `hashFiles('apps/<app>/android/**')` through a step output, as today (actionlint rejects `hashFiles` in a job `if`).
- Upload two files per app: `<app>.apk` and `<app>-<version>-debug.apk`, with `--clobber`.
- Prove it by unzipping the APK in the job and failing if `assets/public/index.html` is missing (`unzip -l ... | grep assets/public/index.html`).
- Add a sentence to the landing page and to HANDOFF: "Debug build. To install a newer one, remove the old one first. Export your records first."
- This job cannot be run locally. Say so in the report and prove it with `actionlint` plus a local `build:native`, `cap sync`, `assembleDebug` of one app.

## High

### H1. The `latest/download` link can 404 for a window, and for a whole release if the APK job fails.

Rests on `release.yml` (`web` and `apk` run after the release exists, upload later) and `docs/landing-page.md` section 5.

`releases/latest/download/visits.apk` follows whichever release is newest. release-please creates the release first, then the jobs upload. During that gap, and permanently if `apk` fails or is skipped by its gate, the newest release has no `visits.apk`. Every `fix:` and `feat:` is a release (AGENTS.md), and the UI rounds in D will make many.

Change: show a visible fallback link to the releases page ("All downloads") next to the direct links. Optionally make release-please create the release as a draft and publish it after the uploads (`draft: true` in config, then `gh release edit --draft=false` as the last step). That one is an owner call because it changes the flow in HANDOFF 7.

### H2. "No `wire.ts` change" is true for bytes and false for the repo's rule about where constants live.

Rests on `packages/core/src/wire.ts` (comment: "Wire constants live here"; `PAIRING_PREFIX`, `QR_PREFIX`, `SMS_PREFIX` sit here as "Text forms"), `AGENTS.md` ("Wire constants live in `packages/core/src/wire.ts` and are frozen"), `.kiro/steering/invariants.md` rule 3, `scripts/check-wire-frozen.ts`.

The join code adds constants that two devices must agree on or the code fails: the alphabet, the check alphabet (`*~$=U`), line length 16, group size 4, version character `1`, modulus 37. There is precedent for putting every other text form's constants in `wire.ts`. The plan puts them in `join-code.ts` and calls the wire untouched. That is a defensible reading, but it is a choice the plan does not state, and the hash guard fails the next worker if they "fix" it by moving the constants.

Change: in A, write one line in `docs/protocol.md` 7.1: "This is a way to write the pairing bytes for typing. Its constants live in `join-code.ts`, not `wire.ts`, because no byte on the wire changes." Add a comment at the top of `join-code.ts` saying the same, and list the constants in 7.1 so the doc is the contract. The owner approval the brief asks for ("The owner should still approve it") must be recorded before A starts, since it decides this. If the owner prefers the constants in `wire.ts`, A needs `.kiro/unfreeze`, an `.kiro/evidence.md` entry, and a new hash in `.kiro/wire.sha256`.

### H3. The typed code format has gaps a test will hit.

Rests on `docs/ux-brief.md` 5.3 and `packages/core/src/circle.ts`.

1. **Line boundaries are lost.** The reader "ignores hyphens and spaces", and the check is per line. If the person types one run, the only way to find lines is to cut every 17 characters. One dropped character then shifts every later line, and the message says "Line 3 does not match" for lines 3, 4 and 5. Change: split on newlines when there are any; cut at 17 only when there are none; report the first bad line only; and say "Line 3 has 15 characters, it should have 16" for a length error.
2. **Padding bits.** 44 to 68 bytes is 352 to 544 bits, not a multiple of 5. The format must say the padding bits are zero and the reader rejects non-zero padding, and that the byte length is `floor(5 * chars / 8)` and a character count that does not round-trip is rejected. Without this, two different texts decode to the same circle. Add a property test for it.
3. **Version character.** `parsePairingLink` returns `UnsupportedVersion` for `v2.`. The code needs the same for a first character other than `1`, and the pasted box must pick the better error when both the link and the code readers say no (prefer the one that matched its anchor).
4. **Check symbols are hostile to chat apps.** `*` and `~` start bold and strike-through in WhatsApp, Telegram, Slack and Signal. The brief's own table says the code travels by chat. A line ending in `*` and another later `*` can be eaten when the person copies the rendered text. `$` and `=` are hard on a phone keyboard and when read aloud. Change: for a code meant to be sent and read, use a check that stays in the data alphabet (for example two characters, or a weighted sum mod 31 or 32 using odd weights, with a test that single errors and adjacent swaps are still caught). If the owner keeps Crockford's mod 37, say in the doc that it is for typing and send the code in a code block.
5. **Pasted prose.** The link has the anchor `v1.`. The code has none, and ordinary words use only Crockford letters. "A pasted box tries the link first, then the code" will pick up words from a sentence. Change: the code reader takes the longest run of lines that each match `^[0-9A-Z -]{N}$` shape, or only accepts the whole box as the code. Add a fuzz test: random sentences must return a typed error and never throw (invariant rule 4).
6. **Name leakage.** The code carries the circle name in clear form in Base32. Same as the link, but the screen text for reading aloud should not suggest the name is secret.

### H4. B and C both need `scripts/make-icons.ts`.

Rests on `scripts/make-icons.ts` line 4 (`const apps = ['visits', 'tally'];`, reads `apps/<app>/static/icon.svg`) and the plan text "Owner of those" for B, and "its own icon and favicon" for C.

C must add `landing` to that list. B owns the file. Also T14 says "`bun scripts/make-icons.ts` outputs all sizes" and "maskable icons keep the shape inside 66 percent", but the script's comment says the mark sits in the central 80 percent and uses the same artwork for maskable files. Maskable safe zone is 80 percent of the image diameter, which is a circle of 40 percent of the width as radius. The brief says 66 percent. They disagree and the script currently does nothing about it.

Change:
- Run B first (the plan order already does). In B, change the script to loop over every `apps/*/static/icon.svg` that exists, and write a separate maskable render with the mark scaled into the safe zone. Then C only adds `apps/landing/static/icon.svg` and runs the script. C never edits the script.
- Decide the 66 percent versus 80 percent figure in B and put it in the script comment.
- B must also change `sizes.ts` expectations if the icon files grow (the precache is about 511 KB of a 1.5 MB budget).

### H5. C and D both write `package.json`, `bun.lock` and the lockfile gate.

Rests on root `package.json` (`workspaces` has `apps/*`, scripts name `visits` and `tally`), `HANDOFF.md` 7.4 (`bun install --frozen-lockfile` fails on drift), `ci.yml`.

- Adding `apps/landing` joins the workspace through `apps/*`. D's per-app shadcn installs (`field`, `input-group`, `alert`, `empty`, `collapsible`, `drawer`, `motion-sv`) also move `bun.lock`. Two workers on `bun.lock` at once give a conflict that cannot be merged by hand.
- Root scripts: `check` already runs `--filter './apps/*' check`, so `landing` needs a `check` script or the root `check` breaks. `e2e` builds only `visits` and `tally`.
- Order in the plan is A, B, C, then D. Make it a rule that C commits its lockfile before D starts, and that D never starts in parallel with C. The plan says "one worker at a time" for D only.

### H6. The landing page links to URLs that do not exist.

Rests on a search of the repo: no `netlify.app` URL appears outside `docs/landing-page.md` section 9 and the specs. `.kiro/specs/ossuary-full-build/requirements.md` 452 only says the owner notes the URLs. `git tag` is empty, `version.txt` is `0.0.0`, so no release exists. The GitHub remote is `Michael-Obele/ossuary`.

Change for C:
- Put all four links in one file, `apps/landing/src/lib/links.ts`: `VISITS_URL`, `TALLY_URL`, `RELEASES_URL = https://github.com/Michael-Obele/ossuary/releases`, `APK_VISITS`, `APK_TALLY`.
- Placeholder: until the owner gives the Netlify URLs, point the two web links at the repository page (`https://github.com/Michael-Obele/ossuary`), label them "Open Visits (link coming)", and mark them not final. Do not guess `ossuary-visits.netlify.app`: the site name may be taken or different.
- Add a unit test that fails when a link still holds the placeholder and an env flag `LANDING_FINAL=1` is set. Use that flag in the release checklist, not in CI, so the gate does not block today.
- APK links: until a release has both files, use the releases page, as `docs/landing-page.md` section 5 already says.

## Medium

### M1. `docs/landing-page.md` is wrong in four places once C builds a SvelteKit app, and no item owns it.

- Section 4: "Do not make this a SvelteKit app", path `landing/`, `publish = "landing"`, `ignore ... -- landing`. New values: `apps/landing`, command `bun run --filter landing build`, `publish = "apps/landing/build"`, `ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- apps/landing"` (add `packages` only if it imports the kit). Copy the shape of `apps/visits/netlify.toml`, including `BUN_VERSION = "1.4.5"`.
- Section 7: "Reuse the theme tokens from `apps/visits/src/lib/layout.css`". The file is `apps/visits/src/routes/layout.css`.
- Section 8: "one file of HTML plus at most one stylesheet" no longer holds. Replace with a size budget (see M8) and keep "no console errors, no network beyond itself, no horizontal scroll at 390 px".
- Section 10 question 3 is answered by C.
Change: add the doc edit to C's ownership. Also update `AGENTS.md` ("two apps"), `.kiro/steering/structure.md` and `tech.md` (ports, folder list).

### M2. Plan D leaves out tasks that matter more than some it includes.

Plan D lists T1, T3, T4, T6 to T10, T12, T13. Missing:
- **T2 Welcome screen.** The brief ranks it fifth by impact and it is the first thing a new person sees. T1, T4 and T10 assume it exists (T10's "start form opens filled" sits behind it). Add it, before T10.
- **T11 "Try it alone".** It conflicts with `docs/protocol.md` 7: "A device that already has a circle refuses to join another." A demo circle makes a one-device circle, so a person who tried it alone must leave (deleting local data after a typed confirmation) before joining. Decide: demo mode is not a circle (local only, banner), or "Join a circle" offers to replace the demo. State it in T11.
- **T16** motion, **T17** accessibility pass (needs axe, see M6), **T18** two real devices. T18 is the only proof for typed codes on the phone and must stay. T15 is optional and can wait.
The plan's "UI design rounds with screenshots, review and improve, repeated" has no stop rule. Give it a number of rounds and a pass condition (for example: screens list from `docs/ux.md` section 2, three widths, light and dark, no axe serious issue).

### M3. The brief's own sample copy fails the repo's plain-words test.

Rests on `packages/kit/test/plain-words.test.ts` (bans `packet`, `bytes?`, `ops?`, `envelope`, `payload`, and any em or en dash in every `packages/kit/src/components/*.svelte` string) and `docs/ux-brief.md` 6.1 step 1 ("share them as sealed packets"), T10 ("24 UTF-8 bytes", "live byte counter").

Change: the Welcome line must not say "packets". The counter must say "12 of 24 letters left" in words a person uses, computed from bytes underneath. A test, not a reviewer, will catch these, so give D workers the ban list in their prompt. Note the test only reads `packages/kit/src/components/` top level, so app-level components (the welcome card) get no check. Extend it or add the same check for `apps/*/src/lib/components/*.svelte`.

### M4. Ports and parallel runs.

Rests on `playwright.config.ts` (`strictPort`, `reuseExistingServer: false`, ports 5181 and 5182), `.kiro/steering/working-rules.md` ("dev or preview servers on ports 5181 and 5182 only"), `.kiro/steering/tech.md`, and the brief's evidence note that another worker already held 5181.

- A and B can run beside each other (A runs only `bun test packages/core`; B runs only sharp). Any item that runs `bun run e2e` or a dev server on 5181 or 5182 must not overlap another. Say that in the dispatch.
- C needs a third port to screenshot and test. The rule allows only two. Pick 5183, add it to `working-rules.md` and `tech.md`, and add a third `webServer` entry to `playwright.config.ts` only if a landing e2e is written. Otherwise test the landing with `vite preview` plus a script, not in the shared Playwright run.

### M5. `contrast.spec.ts` checks token pairs, not screens. Design rounds will pass it and still ship low contrast.

Rests on `e2e/contrast.spec.ts` (`TEXT_PAIRS`, `EDGE_PAIRS`, only `/about`).

- It fails if a design round renames or removes a token in the list, or drops `--border` below 3:1 (a past finding).
- It does not look at new tokens. The brief adds a success, a warning for the channel note, tally marks and a beam line. Add each new token pair to the lists in the same change as the token.
- It reads tokens from `documentElement`, so the landing page is only covered if it uses the same token names.
- It never checks text drawn over a gradient, an image or a `muted` surface in a real screen.
Change: when a round changes tokens, the worker edits the spec's lists. Add one rendered check on the new Welcome and success screens (axe, or compute the contrast of the actual text nodes).

### M6. `a11y-names.spec.ts` has a fixed route list and misses new states.

Rests on `e2e/a11y-names.spec.ts` (`routes` arrays, header comment "Axe is not installed in this repo").

- New routes or sub-states (Welcome, "Add another device", the Type door, the success card, a `<dialog>`) are not visited. The check only loads each URL cold.
- T17 asks for "axe has no serious or critical issues". Axe is not installed. That is a new dev dependency (`@axe-core/playwright`), a lockfile change, a download on a metered connection, and an entry for `THIRD_PARTY.md` if it counts. Either approve it now or reword T17 to the DOM name check plus a keyboard and focus script.
- It uses `textContent` for names, so a button with visible text and `aria-label` that disagree passes. Fine for now, but design rounds that add icon-only buttons (Copy, Share) must carry `aria-label` and this spec will only prove that they have one.
Change: make each D task add its new states to the route or action list in the same change, and ask T17 for the dependency decision before it is dispatched.

### M7. Generated code and the repo scans.

Rests on `scripts/check-repo.ts` (`noEmOrEnDash` scans every `docs`, `apps`, `packages/kit` text file; `noOnDirectiveOrReactiveStatement` scans every `.svelte`, `.ts`, `.js` under `apps` and `packages/kit`), `eslint.config.js` (ignores `apps/*/src/lib/components/ui/**` only for ESLint), `scripts/third-party.ts` (`WORKSPACE_DIRS` includes `apps`), `THIRD_PARTY.md`.

- Copied shadcn-svelte and sv-animations files can hold `on:` directives, `$:` statements or an en dash in a comment. ESLint skips the `ui` folder, `check-repo` does not. Run `bun scripts/check-repo.ts` after each add, and fix by editing the copy.
- Every new runtime dependency (`motion-sv`, the landing's own) changes the generator output, so `thirdPartyMatchesGenerator` fails until `bun scripts/third-party.ts` is re-run and the file is committed. Put that in C and in each D task that adds a dependency.
- `check-repo.ts` is not in `verify.ts` or `ci.yml`. It will not run unless a worker runs it. Say so in each prompt, or add it to `verify`.

### M8. The landing app is invisible to `verify`, CI and the size budget.

Rests on `scripts/verify.ts` (`TYPE_TARGETS` and the two `build:` steps list `visits` and `tally` by name), `scripts/sizes.ts` line 114 (`['visits', 'tally']`), `package.json` `e2e` script, `.kiro/steering/svelte-kit-3.md`.

- `verify` formats and lints everything (it will check the landing) but does not run `svelte-check` or the build for it. CI would go green with a broken landing. Add `apps/landing` to `TYPE_TARGETS` and a `build:landing` step, and to `sizes.ts` with its own budget (a landing with Magic UI effects should state a number, for example 150 KB gzip first load, and lazy-load the effects).
- Steering says every app is `ssr = false` with `fallback: 'index.html'`. For a landing page that makes the first paint empty without JavaScript and gives link previews no text. The steering rule is about the two sync apps. Use `prerender = true` for the landing and record the exception in the C report and in `svelte-kit-3.md`.
- The landing needs no service worker and no manifest. `docs/landing-page.md` section 3 says a third app means "a third service worker"; say in C that it adds none.
- Owner asked for sv-animations. `docs/ux-brief.md` section 10 says it did not measure bundle size and `motion-sv` is a new dependency. C should measure and report it. Respect `prefers-reduced-motion`.

### M9. Kit rule versus brief section 9.

Rests on `.kiro/steering/svelte-kit-3.md` ("`@ossuary/kit` components ... never import shadcn components") and `docs/ux-brief.md` section 9 (recommends both: join screens in kit in plain Tailwind, welcome and settings in apps).

Plan D says "kit UX screens". The shadcn components the brief names (`field`, `input-group`, `alert`, `collapsible`, `drawer`) and the sv-animations effects (`animated-beam`, `number-ticker`) cannot be imported from `packages/kit`. The two apps would each hold a copy, so a D worker editing a kit screen and an app screen touches three places. Give each D task a "kit part" and an "app part" list, or the worker will import `bits-ui` from the kit and break the rule. Motion in the kit is CSS only (brief section 10 fallback).

### M10. First-load frame and `app.html` (T13) cross two owners.

T13 changes each `app.html` for a static first frame. The vite-pwa precache lists `/` and the offline spec asserts it works offline. `docs/ux.md` token script is in `app.html`. A static frame also must match the theme tokens or it flashes. Give T13 an acceptance line: `e2e/offline.spec.ts` passes and `bun scripts/sizes.ts` shows no budget miss.

### M11. Tally success card.

Brief 8.3 says Tally stays quiet; 8.4 says show a match line after the second pass for both apps. The T12 acceptance is written for both. Add a Tally clause: no animation, totals side by side. Also, "after the second direction" needs state that survives a page reload (`/sync` full load resets the screen state per the specs). Say where that flag lives (session state or a record), or the card never shows "match".

### M12. A hidden coupling: the pairing link origin for the web copy.

`PairScreen.svelte` line 33 builds `pairingLink(circle, origin)`, with `origin` from the page. Once the landing page links to the apps, a joiner who opens the link on another phone goes to the app's own Netlify URL. Fine. But a phone camera that opens the link on a device that has the APK, not the web app, starts a web copy and a second, separate device. Brief 6.1 mentions this and puts a line in Settings. T4 and T9 need the line on the join screen, not only Settings. Add to T4 acceptance.

## What I did not check

- I did not run the e2e, build or tests (read only, and ports 5181 and 5182 may be in use by another worker).
- I did not fetch Crockford's page or the sv-animations manifest again. The check maths I verified by running the six sample lines and by the number theory above.
- I did not read `docs/ux-brief.md` sections 1 to 4 and 12 beyond a skim, and did not open the screenshots.
- Whether `releases/latest/download/<name>` serves correctly while a release is being edited is GitHub behaviour I have not tested.

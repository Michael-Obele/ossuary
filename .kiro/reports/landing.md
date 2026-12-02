# Landing app and release workflow fix

Date: 2026-12-02. Item: it_aab6b47b. Nothing was pushed. The release workflow was not run on GitHub; it cannot be run locally.

## What was built

`apps/landing` is a SvelteKit 3 static app, prerendered to one `index.html`. It has no service worker, no manifest and no PWA plugin. Dev and preview port is 5183 only (added to `.kiro/steering/working-rules.md` and `tech.md`).

| Part | Where |
| --- | --- |
| Every outside link | `apps/landing/src/lib/links.ts` (`VISITS_URL`, `TALLY_URL`, `RELEASES_URL`, `APK_VISITS`, `APK_TALLY`) |
| Link test | `apps/landing/test/links.test.ts`. `LANDING_FINAL=1 bun test apps/landing` fails while a link holds the placeholder (seen failing: `VISITS_URL` expected false, received true). Without the flag it skips that one test. |
| shadcn-svelte (found with the shadcn-svelte MCP, added with the CLI, no `init`) | `button`, `card`, `badge`, `alert`, `separator` in `apps/landing/src/lib/components/ui` |
| sv-animations | `animated-beam` (Magic UI) in `apps/landing/src/lib/components/magic/animated-beam`, new dependency `motion-sv` |
| Netlify | `apps/landing/netlify.toml`, same shape as Visits, ignore rule on `apps/landing` only |
| Icon | `apps/landing/static/icon.svg` (two doors, two arrows), PNGs by `bun scripts/make-icons.ts` after the icons commit `0c7d308` landed |

Content: "Demo data only" at the top, two cards (Visits, Tally) each with "Open ... (link coming)" and "Download for Android", a "Not final" badge and note, an "All downloads" link, the line "Debug build. To install a newer one, remove the old one first. Export your records first.", a "Why the Android app" block, a four step how-it-works strip, and a footer that says no analytics and no cookies. The Desktop card is not built (no artifact exists). The web links point at the repository page and nothing guesses a `netlify.app` name.

Smart default: on an Android user agent the app button becomes the filled one. The prerendered HTML is the same for everyone.

Skills used: ui-ux-pro-max (priority rules: contrast, 44 px targets, no emoji, reserve space), conversion-psychology (smart default, plain action-outcome button labels, no fake urgency), motion-psychology (one effect, only where it teaches direction, ease-out, reduced motion), better-ui (nested radius, hover only on hover devices through Tailwind 4, outline and tint over shadow), accessibility (skip link, landmarks, one h1, no focus removal, reduced-motion media query, decorative icons hidden). I did not run the ui-ux-pro-max search script; I applied its rule table from SKILL.md.

sv-animations: `llms.txt` and the skills page both fetched on the first try. I read the manifest and the `animated-beam` page.

## Design rounds

Screens are in `.kiro/reports/screens/landing-r<round>-<width>-<light|dark>.png` (390, 768, 1280). `-fold` files show the first 844 px at the phone size. `landing-r3-beam-1280-light.png` shows the strip with the beam.

| Round | What I saw | What changed |
| --- | --- | --- |
| 1 | Works in both schemes. At 390 px the second card sat below the first screen (page 2014 px high). The per-card "not final" note repeated twice. The logo mark was a muddy 36 px drawing. The strip had two plain phone icons. | First build. |
| 2 | (after the changes) | One shared "Not final" line instead of two. Smaller hero text and spacing on phones, so the demo warning and both cards' buttons fit in the first 844 px. The logo is now the icon tile. A faint app mark sits behind each card header. The strip gets app colours and captions ("Your phone", "Second device"). |
| 3 | At 768 px the Visits header was taller than the Tally header, so the buttons did not line up. At 1280 px the strip was a wide empty box. | `min-h-28` on card headers (buttons line up). From 1024 px the steps stand left and the strip right. Beam path width 4 so it shows over the dashed line. Favicon and apple-touch links. Final set re-shot. |

## Checks that ran

| Check | Result |
| --- | --- |
| `bunx svelte-check` in `apps/landing` (`bun run check`) | 0 errors, 0 warnings |
| `bunx eslint .` in `apps/landing` | exit 0 |
| `bunx prettier --check` on `apps/landing`, `scripts`, `.github`, `HANDOFF.md`, `docs/landing-page.md` | pass |
| `bun test apps/landing scripts` | 0 fail (the `LANDING_FINAL` test skips unless the flag is set) |
| Horizontal scroll, 390, 768, 1280, light and dark | `scrollWidth == clientWidth` in all six |
| Console errors and warnings, same six runs | 0 |
| Requests outside `localhost:5183` | 0 |
| Text contrast, measured from pixels (text colour against its own background, 390 and 1280, both schemes) | lowest 5.16:1 (Tally title, light). Nothing below 4.5:1 (3:1 for 24 px and up). One false hit, the hidden skip link. |
| Beam lazy load | 11 scripts at load, 1 more after the strip scrolls into view. Under `prefers-reduced-motion: reduce`: 0 more, and no beam in the DOM. |
| `bun scripts/check-repo.ts` | 9 of 10 pass. The failing one, `no-em-or-en-dash`, hits two git-ignored built files under `apps/*/android/app/src/main/assets/public` (an old `cap sync` copy). It failed before I started. It does not touch tracked files. |
| `actionlint .github/workflows/release.yml` | exit 0 |

`bun scripts/verify.ts --fast`: passed at the first commit (0cbd8b7). A later run failed in `packages/kit` and `apps/*/src/routes` (type errors on `FACE_TO_FACE`, a Prettier warning on `pair-view.ts`, kit tests), all in files another worker had open and changed. None of my files were in the failure list. See the final run in the work report.

## Sizes (`bun scripts/sizes.ts`)

| | Value | Budget |
| --- | --- | --- |
| Landing first-load JS, gzip (all nodes counted, because it is a one page site) | 59.8 KB | 150 KB |
| Landing CSS, gzip | 6.8 KB | |
| Landing HTML, gzip | 5.1 KB | |
| Beam lazy chunks, gzip (motion-sv plus the beam) | 54.7 KB, loaded only when the strip is in view | not in first load |

The ux-brief rule was: build it in CSS if the effect adds more than about 15 KB to first load. It adds 0 KB to first load, so the library stays. If the 55 KB lazy cost ever matters, a CSS stroke-dashoffset line would replace it.

`scripts/sizes.ts` now measures `landing` with its own budget and no precache budget (no `sw.js`). `scripts/verify.ts` type-checks `apps/landing` and has a `build:landing` step. The root `check` script covers it through `apps/*`. `dev:landing` was added. `THIRD_PARTY.md` was regenerated (it also picked up four Capacitor lines that were already stale in HEAD).

## Release workflow

`.github/workflows/release.yml`, job `apk`, matrix over `visits` and `tally`. Per app: gate step output (`apps/<app>/android/gradlew` exists), setup-bun, setup-node 24 (the Capacitor CLI declares `node >=24`), setup-java Temurin 21, `bun install --frozen-lockfile`, `bun run --filter "$APP" build:native`, `bunx cap sync android` in the app folder, `./gradlew assembleDebug`, a check that `unzip -l` lists `assets/public/index.html` (the job fails if not), then `gh release upload "$TAG" <app>.apk <app>-<version>-debug.apk --clobber`. Draft releases were not adopted. Documented in `HANDOFF.md` section 7 and `docs/landing-page.md` sections 4 and 5.

Local proof for Visits, with the env from the brief:

| Step | Exit | Evidence |
| --- | --- | --- |
| `bun run --filter visits build:native` | 0 | no `build/sw.js` |
| `bunx cap sync android` in `apps/visits` | 0 | "Sync finished in 0.199s" |
| `./gradlew assembleDebug --offline` | 0 | "BUILD SUCCESSFUL in 2m 40s", `app-debug.apk` 4,955,095 bytes |
| The workflow's APK check | pass | `unzip -l` lists `assets/public/index.html` (2758 bytes) |

Not proven: the Tally APK was not built here, `gh release upload` was not run, and the Gradle run used `--offline` (the Gradle cache was warm), which the workflow does not. After the proof I rebuilt Visits with the normal `bun run --filter visits build` (exit 0, `sw.js` present), so `apps/visits/build` is a normal build again. Nobody ran a release on GitHub, so the new job has not run there.

One correction I made while writing: I first wrote that `grep -q` on a pipe always fails under `pipefail`. A test here exited 0, so the docs now say it "can fail". The workflow captures the listing first either way.

## Skipped or not checked

- No landing end to end test in Playwright (the brief said not to touch the shared run). The checks above ran through a throwaway script outside the repo.
- Svelte MCP `svelte-autofixer` was not run (the server was still starting); `svelte-check` and ESLint with the svelte plugin were.
- Not tested on a real phone or in Firefox or Safari. No screen reader pass.
- `LANDING_FINAL=1` is a release checklist step, not part of CI, as the reviewer asked.
- `README.md` still says "Two apps". It does not mention `dev:landing`.

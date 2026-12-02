# Landing page: one door for two apps

Status: built as `apps/landing`. The two web links are placeholders until the owner gives the Netlify addresses. The release workflow now uploads the stable APK names the page links to, but no release exists yet, so those links lead to the releases page until the first release.

---

## 1. Why this exists

The two apps deploy as two separate Netlify sites, so they get two separate URLs. A visitor
arriving from the hackathon page has no single place to land, and no obvious way to get the APK.

```mermaid
flowchart LR
  A["visits.example.com"] --> X["web app"]
  B["tally.example.com"] --> Y["web app"]
  C["GitHub releases"] --> Z["APK and desktop bundle"]
  L["landing page"] --> A
  L --> B
  L --> C
```

One static page fixes that. It is a signpost, not a product.

---

## 2. What it is

A single prerendered page with three ways out:

| Target                 | The link goes to                 | Who it is for                                                    |
| ---------------------- | -------------------------------- | ---------------------------------------------------------------- |
| Visits, in the browser | The visits Netlify site          | Anyone on a phone or desktop who wants to try it                 |
| Tally, in the browser  | The tally Netlify site           | Same                                                             |
| Android app            | The APK download                 | People who want the camera to work reliably                      |
| Desktop app            | The Tauri bundle, when it exists | Not built. The page has no desktop card until an artifact exists |

It also says, plainly and early, that everything is demo data. That line is a repo rule, not
decoration.

---

## 3. Why not one site for both apps

Already settled, and worth restating so nobody redoes the work. Two apps in one publish directory
collide three ways:

- Both builds emit absolute `/_app/...` asset paths, so one overwrites the other.
- Both declare a web manifest with `start_url` and `scope` of `/`, so only one can be installed.
- `_redirects` has `/*  /index.html  200`, and only one `index.html` can answer.

A landing page is the cheap version of "one door". It links, it does not merge.

---

## 4. Where it lives

A third SvelteKit app in this repo, `apps/landing`, deployed as a third Netlify site. The first
plan said plain HTML. The owner asked for shadcn-svelte and sv-animations, and a prerendered
SvelteKit page can still be one `index.html`, so the plan changed.

```
/
├─ apps/
│  ├─ visits/
│  ├─ tally/
│  └─ landing/
│     ├─ src/lib/links.ts   every outside link, in one file
│     ├─ static/icon.svg    the page's own icon (two doors, two arrows)
│     └─ netlify.toml
└─ package.json
```

How it differs from the two apps:

| Part            | Visits and Tally                      | Landing                                   |
| --------------- | ------------------------------------- | ----------------------------------------- |
| Rendering       | `ssr = false`, `fallback: index.html` | `prerender = true`, no fallback           |
| First paint     | Empty until the script runs           | Text and links are in the HTML            |
| Service worker  | Yes                                   | None                                      |
| Web manifest    | Yes                                   | None. It is not an installable app        |
| Dev and preview | 5181 and 5182                         | 5183                                      |
| First-load JS   | 200 KB gzip budget                    | 150 KB gzip budget (`scripts/sizes.ts`)   |
| Packages        | `@ossuary/*`                          | None. It imports nothing from `packages/` |

`apps/landing/netlify.toml`:

```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
command = "bun run --filter landing build"
publish = "apps/landing/build"
ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- apps/landing"

[build.environment]
BUN_VERSION = "1.4.5"
```

Create the third site the same way as the others: base directory empty, package directory
`apps/landing`, publish directory `apps/landing/build`. The ignore rule lists only `apps/landing`
because the page imports nothing from `packages/`. Add `packages` if that ever changes.

---

## 5. The APK link, and the traps in it

GitHub gives a stable download URL only when the asset name is stable:

```
https://github.com/<owner>/<repo>/releases/latest/download/<asset-name>
```

Decision: the release uploads both names for each app. `visits.apk` and `tally.apk` keep the
direct link working. `visits-<version>-debug.apk` and `tally-<version>-debug.apk` keep the record.
They are the same file. The page links to the stable names, defined in `apps/landing/src/lib/links.ts`.

Three traps, and what covers each:

| Trap                                                                                                                                                                            | Cover                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The newest release has no APK for a while. release-please creates the release first, and the uploads come later. If the APK job fails it stays that way.                        | The page always shows an "All downloads" link to the releases page next to the direct links.                                                   |
| An APK built without the web app opens to a blank screen. `app/src/main/assets/public` is git-ignored, so a clean runner has none.                                              | The job builds with `build:native`, runs `bunx cap sync android`, then checks that the APK lists `assets/public/index.html`, and fails if not. |
| A debug APK is signed by the runner's throwaway key. Every release has a different key, so Android will not install one over another. Removing the old app deletes its records. | The page says: "Debug build. To install a newer one, remove the old one first. Export your records first."                                     |

The release workflow is `.github/workflows/release.yml`. The `apk` job runs once per app (a matrix
over `visits` and `tally`). For each app, in order:

1. Gate on `apps/<app>/android/gradlew`, as a step output. actionlint rejects `hashFiles` in a job-level `if`.
2. `bun run --filter <app> build:native` (no service worker in the APK).
3. `bunx cap sync android` in the app folder. The Capacitor CLI needs Node 24, so the job installs it.
4. `./gradlew assembleDebug` in `apps/<app>/android`, with Temurin 21.
5. Fail if `unzip -l` of the APK does not list `assets/public/index.html`.
6. `gh release upload` of `<app>.apk` and `<app>-<version>-debug.apk` with `--clobber`.

Draft releases are not used. Making release-please create drafts and publish them after the uploads
would close the 404 window, but it changes the flow in `HANDOFF.md` section 7, and that is the
owner's call.

The workflow cannot run locally. It was checked with `actionlint` and by running the same three
commands for Visits by hand. See `.kiro/reports/landing.md` for what ran.

If an APK download has to be gated, do not. It is a hackathon; a click and a warning is enough.

---

## 6. Content rules

- Say demo data only, near the top, in the same words the apps use.
- Say what the Android app adds: the camera works inside the app, so pairing needs no browser.
- Add a short how-it-works strip: start a circle, add a second device by link, code or camera, records travel as sealed messages, no server.
- Until the Netlify addresses exist, the two web buttons read "Open Visits (link coming)", carry a "Not final" badge, and point at the repository page. Never guess a `netlify.app` name.
- Do not promise an install store. There is no Play Store listing and none is planned.
- No analytics, no cookies, no consent banner. The page has nothing to measure.
- No horizontal scroll at 390 px wide, and the demo warning, both cards and their buttons fit the first screen.
- Links open the web apps in the same tab, downloads in a new one.
- If the desktop bundle does not exist yet, hide that card rather than shipping a dead link.

---

## 7. Design notes

- The theme tokens are copied from `apps/visits/src/routes/layout.css`, not imported. Two more
  tokens, `--visits` and `--tally`, are each app's own primary colour, so a card reads as its app.
- Two cards, a short "why Android" block and the how-it-works strip. No hero image. The only
  expressive touches are the arched "door" on each card and one animated effect.
- The one effect is the animated beam from sv-animations (`magic/animated-beam`). It shows which
  way a sealed message travels, so it carries meaning. It loads only when the strip scrolls into
  view, and not at all under `prefers-reduced-motion`, where the same picture stands still.
- Contrast matters more than polish. The repo enforces contrast in `e2e/contrast.spec.ts` for the
  apps; the landing page is held to the same bar, but that spec does not cover it.
- Skills used for the design: ui-ux-pro-max, conversion-psychology, motion-psychology, better-ui
  and accessibility.

---

## 8. Acceptance

- [x] The page prerenders to one `index.html` with its text and links in it.
- [x] It makes no network request beyond itself, and logs nothing to the console.
- [ ] Both web app links resolve to the real Netlify URLs. Open until the owner gives them. Run
      `LANDING_FINAL=1 bun test apps/landing` in the release checklist. It fails while a link
      holds the placeholder.
- [x] APK links point at `releases/latest/download/<app>.apk`, with an "All downloads" link
      beside them.
- [x] At 390 px wide there is no horizontal scroll, and the demo warning is visible without scrolling.
- [x] First-load JS stays under 150 KB gzip (`bun scripts/sizes.ts`).
- [ ] The third Netlify site publishes only `apps/landing`. `netlify.toml` is written; the site is
      created by the owner.

## 9. Non-goals

- Not an app directory, no search, no filters.
- Not a replacement for the web apps.
- No server code, no functions, no edge handlers. Static files only.
- No custom domain work. Subdomains on `netlify.app` are fine for the hackathon.

## 10. Questions settled, and one open

1. Which URL is the main link for the submission? Still open. The page is the better one, because
   it shows the demo warning before anyone enters data.
2. A fourth link for the desktop bundle? No. The Tauri bundle does not exist, so there is no card.
   Add one when a release holds the file.
3. Stable APK name or the releases page? Both. See section 5.

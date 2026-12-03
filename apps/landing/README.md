# Landing page

One static page that links to both web apps and both Android APKs.

> Demo data only. Do not enter real patients or real money. This page is a signpost, not a product.

![Prerendered](https://img.shields.io/badge/rendering-prerendered-blue)
![No analytics](https://img.shields.io/badge/analytics-none-green)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

## Contents

- [What the page does](#what-the-page-does)
- [Why it is a separate page](#why-it-is-a-separate-page)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Links live in one file](#links-live-in-one-file)
- [Deploy](#deploy)
- [Project layout](#project-layout)
- [How this app differs from the other two](#how-this-app-differs-from-the-other-two)
- [Design](#design)
- [Testing](#testing)
- [Status](#status)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Documentation](#documentation)
- [Licence](#licence)

## What the page does

The page has two cards, one for Visits and one for Tally. Each card links to the live web app and to a stable APK download. An `All downloads` link points at the releases page as a fallback. A short block explains why the Android app is worth using: the camera works inside it, so pairing needs no browser. A strip at the bottom shows how records travel as sealed messages.

The demo warning sits near the top, before any link. The page has no analytics, no cookies, and no consent banner. It makes no request beyond itself.

## Why it is a separate page

Visits and Tally deploy as two Netlify sites, so they have two URLs. A visitor arriving from the hackathon page needs one door. Merging the two builds into one site does not work:

- Both builds emit absolute `/_app/...` asset paths, so one overwrites the other.
- Both declare a web manifest with `start_url` and `scope` of `/`, so only one can be installed.
- `_redirects` sends every path to one `index.html`, and only one `index.html` can answer.

The landing page links out. It does not merge the apps and it does not import anything from `packages/`.

## Requirements

| Requirement      | Version or note                                                   |
| ---------------- | ----------------------------------------------------------------- |
| Bun              | 1.4.5 or newer. Netlify pins 1.4.5 in `netlify.toml`.             |
| Host             | Any static file host. Netlify is configured in this repo.         |
| Runtime packages | None from `@ossuary/*`. The page only links to the apps.          |
| Android SDK      | Not needed. The page links to APKs built by the release workflow. |

## Quick start

Run these from the repo root:

```sh
bun install
bun run dev:landing
```

Open <http://localhost:5183>. The port is fixed, so a busy port fails instead of moving to another one.

Build and preview the static output:

```sh
bun run --filter landing build
bun run --filter landing preview
```

The build writes one prerendered `index.html` with its text and links already in it to `apps/landing/build`.

## Links live in one file

Every outside link is defined in `apps/landing/src/lib/links.ts`. That is the file to check when a release or a site URL changes.

| Constant       | Target                                |
| -------------- | ------------------------------------- |
| `VISITS_URL`   | `https://oss-visits.netlify.app/`     |
| `TALLY_URL`    | `https://oss-tally.netlify.app/`      |
| `RELEASES_URL` | The GitHub releases page              |
| `APK_VISITS`   | `releases/latest/download/visits.apk` |
| `APK_TALLY`    | `releases/latest/download/tally.apk`  |

The release workflow uploads both a stable name and a versioned copy for each app. The stable names keep `latest/download` working across releases. Web links open in the same tab. Downloads open in a new tab with `noopener noreferrer`.

## Deploy

Create a third Netlify site with these settings:

| Setting           | Value                |
| ----------------- | -------------------- |
| Base directory    | empty                |
| Package directory | `apps/landing`       |
| Publish directory | `apps/landing/build` |

`apps/landing/netlify.toml` runs `bun run --filter landing build` and ignores builds when nothing under `apps/landing` changed. Add `packages` to that ignore rule only if the page starts importing shared code.

## Project layout

```text
apps/landing/
  src/routes/+page.svelte       the one page
  src/routes/layout.css         theme tokens copied from Visits
  src/lib/links.ts              every outside link
  src/lib/components/           AppCard, HowItWorks, Mark, and shadcn-svelte ui
  src/lib/components/magic/     the animated beam
  static/icon.svg               the page icon, two doors with two arrows
  test/links.test.ts            link test
  netlify.toml                  build and publish settings
```

## How this app differs from the other two

| Part                  | Visits and Tally            | Landing                              |
| --------------------- | --------------------------- | ------------------------------------ |
| Rendering             | `ssr = false`, SPA fallback | `prerender = true`, no fallback      |
| First paint           | Empty until the script runs | Text and links are in the HTML       |
| Service worker        | Yes                         | None                                 |
| Web manifest          | Yes                         | None. This is not an installable app |
| Dev and preview port  | 5181 and 5182               | 5183                                 |
| First load JavaScript | 200 KB gzip budget          | 150 KB gzip budget                   |
| Shared packages       | `@ossuary/*`                | None                                 |

## Design

Theme tokens are copied from `apps/visits/src/routes/layout.css`, not imported. Two extra tokens, `--visits` and `--tally`, give each card its app's colour. The cards use an arched door shape. There is no hero image.

The one animated effect is a beam from `motion-sv`. It shows which way a sealed message travels. It loads only when the strip scrolls into view, and it stays still under `prefers-reduced-motion`. A skip link, visible focus, and 44 px touch targets keep the page usable by keyboard and touch.

## Testing

```sh
bun test apps/landing      # 4 tests across 1 file
bun scripts/sizes.ts       # checks the 150 KB gzip budget
```

The link test checks the outside URLs. The size script checks the first load budget. The Playwright suite covers the two apps, not this page. Check the page by hand at 390 px wide: there must be no horizontal scroll, and the demo warning, both cards, and their buttons must fit the first screen.

## Status

Done:

- The page prerenders to one `index.html` with text and links in it.
- It makes no network request beyond itself and logs nothing to the console.
- APK links point at the stable names, with an `All downloads` link beside them.
- Both web links point at live Netlify URLs. Both returned HTTP 200 on 2026-12-02.
- At 390 px wide there is no horizontal scroll and the demo warning is visible without scrolling.
- First load JavaScript is under 150 KB gzip.

Still open:

- The third Netlify site is configured in `netlify.toml` but created by the owner.
- The main submission URL is not chosen yet. The landing page is the better choice because it shows the demo warning first.
- There is no desktop card. Add one when a release holds a desktop bundle.

## Troubleshooting

| Problem                                        | What to do                                                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| A direct APK link returns 404.                 | There is no release yet. Use `All downloads`, then check the stable names after the first release. |
| A newer APK will not install over the old one. | Until the release key is set, remove the old app first. Sync records elsewhere first.              |
| A web or download link is wrong.               | Edit `apps/landing/src/lib/links.ts`, then run `bun test apps/landing`.                            |
| The page looks broken at 390 px.               | Check the card grid and the demo warning before changing the theme tokens.                         |
| Someone asks for a desktop download.           | There is no bundle yet. Do not add a dead link.                                                    |

## Contributing

Write Conventional Commits. `feat:`, `fix:`, and `deps:` trigger a release; `chore:` and `docs:` do not. Every commit is a patch bump, and a `!` in the type is a minor. Never a major, and never hand-set `1.0.0`. Squash merge only. The release rules are in [AGENTS.md](../../AGENTS.md).

## Documentation

- [Landing page design notes](../../docs/landing-page.md)
- [Root README](../../README.md)
- [Visits app](../visits/README.md)
- [Tally app](../tally/README.md)
- [Release workflow](../../.github/workflows/release.yml)
- [AGENTS.md](../../AGENTS.md)

## Licence

MIT. See [LICENSE](../../LICENSE). Runtime licences are in [THIRD_PARTY.md](../../THIRD_PARTY.md).

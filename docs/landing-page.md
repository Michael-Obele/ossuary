# Landing page: one door for two apps

Status: not built. This is the plan for whoever builds it. Nothing here is implemented yet.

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

A single HTML page with three ways out:

| Target                 | The link goes to                 | Who it is for                                     |
| ---------------------- | -------------------------------- | ------------------------------------------------- |
| Visits, in the browser | The visits Netlify site          | Anyone on a phone or desktop who wants to try it  |
| Tally, in the browser  | The tally Netlify site           | Same                                              |
| Android app            | The APK download                 | People who want the camera to work reliably       |
| Desktop app            | The Tauri bundle, when it exists | Optional, hides itself until there is an artifact |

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

Recommended: a plain static folder in this repo, deployed as a third Netlify site.

```
/
├─ apps/
│  ├─ visits/
│  └─ tally/
├─ landing/
│  ├─ index.html          plain HTML, no build step
│  ├─ styles.css          optional, keep it small
│  └─ netlify.toml
└─ package.json
```

`landing/netlify.toml`:

```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
# No build. The folder is the output.
publish = "landing"
# Rebuild only when the page itself changes.
ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- landing"
```

Then create the third site the same way as the others: base directory empty, package directory
`landing`, publish `landing`.

Do not make this a SvelteKit app. It has no routes, no state and no data. A third app adds a third
build, a third service worker and a third set of icons for nothing.

---

## 5. The APK link, and the trap in it

GitHub gives a stable download URL only when the asset name is stable:

```
https://github.com/<owner>/<repo>/releases/latest/download/<asset-name>
```

`HANDOFF.md` section 7 currently plans the name `visits-<version>-debug.apk`. The version changes on
every release, so that URL breaks on the next release.

Three ways out, pick one and write it down:

| Option                      | URL                                            | Cost                              |
| --------------------------- | ---------------------------------------------- | --------------------------------- |
| Stable asset name           | `releases/latest/download/visits.apk`          | Loses the version in the filename |
| Both names                  | upload `visits.apk` and `visits-<version>.apk` | Two copies of one binary          |
| Link the page, not the file | `releases/latest`                              | One extra click, always correct   |

**Recommendation:** stable name `visits.apk` and `tally.apk`, plus a versioned copy for the record.
That keeps the direct download working and the archive honest.

Until the release workflow exists, every APK link on the page should point at
`https://github.com/<owner>/<repo>/releases` rather than a download URL that 404s.

If an APK download has to be gated, do not. It is a hackathon; a click and a warning is enough.

---

## 6. Content rules

- Say demo data only, near the top, in the same words the apps use.
- Say what the Android app adds: the camera, so pairing works without a browser.
- Do not promise an install store. There is no Play Store listing and none is planned.
- No analytics, no cookies, no consent banner. The page has nothing to measure.
- One screen on a phone. No horizontal scroll at 390 px wide.
- Links open the web apps in the same tab, downloads in a new one.
- If the desktop bundle does not exist yet, hide that card rather than shipping a dead link.

---

## 7. Design notes

- Reuse the theme tokens from `apps/visits/src/lib/layout.css` so the page does not look like a
  different product. Copy the values, do not import the app.
- Two cards plus one download row is enough. Do not build a marketing page with a hero image.
- Contrast matters more than polish. The repo already enforces contrast in
  `e2e/contrast.spec.ts` for the apps; hold this page to the same bar even though that spec does not
  cover it.

---

## 8. Acceptance

- [ ] The page is one file of HTML plus at most one stylesheet.
- [ ] It loads with no console errors and no network requests beyond itself.
- [ ] Both web app links resolve to the real Netlify URLs.
- [ ] APK links resolve, or point at the releases page, never at a 404.
- [ ] At 390 px wide there is no horizontal scroll, and the demo warning is visible without
      scrolling past it.
- [ ] The third Netlify site publishes only `landing`, and its `ignore` rule stops it rebuilding
      when only the apps change.

## 9. Non-goals

- Not an app directory, no search, no filters.
- Not a replacement for the web apps.
- No server code, no functions, no edge handlers. Static files only.
- No custom domain work. Subdomains on `netlify.app` are fine for the hackathon.

## 10. Questions to settle before building

1. Which URL wins if one is picked as the "main" link for the submission, the landing page or
   Visits directly?
2. Do we want a fourth link for the desktop bundle on the same page, or a separate note?
3. Does the APK keep the stable name from section 5, or link the releases page?

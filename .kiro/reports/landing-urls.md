# Landing: link the live Netlify URLs

Date: 2026-12-02. Scope: apps/landing, README.md, docs/landing-page.md.

## What changed

- `apps/landing/src/lib/links.ts`: `VISITS_URL` is `https://oss-visits.netlify.app/` and `TALLY_URL` is `https://oss-tally.netlify.app/`. Removed `PLACEHOLDER_URL` and `isPlaceholder`, which are now dead.
- `apps/landing/src/lib/components/AppCard.svelte`: the web button reads "Open Visits" / "Open Tally", with no "(link coming)" label. Added `rel="noopener noreferrer"`. The web button has no `target`, so it still opens in the same tab, as docs/landing-page.md says.
- `apps/landing/src/routes/+page.svelte`: removed the "Not final" badge block and its Badge import. The APK links and everything else are unchanged.
- `apps/landing/test/links.test.ts`: the placeholder tests and the `LANDING_FINAL` skip test are gone. A new test checks the two live URLs.
- `README.md`: both app names link to their live URLs. The "Live apps" line now carries both links.
- `docs/landing-page.md`: the status line, the web-button rule and the checklist now show the live URLs. The checklist item "Both web app links resolve to the real Netlify URLs" is ticked, with the HTTP 200 evidence.

## Checks

- `bun test apps/landing`: 4 pass, 0 fail.
- `bun run check` in apps/landing: 0 errors, 0 warnings.
- `bun run build` in apps/landing: exit 0. `build/index.html` has `href="https://oss-visits.netlify.app/" rel="noopener noreferrer"` and `href="https://oss-tally.netlify.app/" rel="noopener noreferrer"`. It has no "link coming" or "Not final" text.
- Prettier check on the six files I changed: all pass.
- Screenshots: `.kiro/reports/landing-urls/landing-390.png` and `.kiro/reports/landing-urls/landing-1280.png`. Both are full page. The browser found the two `netlify.app` links with the right `rel` at both widths.
  - Caveat: my own preview on port 5183 failed to start because another process (`vite dev`, pid 730313) already holds that port. The screenshots come from that dev server. It reads the current source, so it shows my edits. I did not stop that process because it is not mine.

## Not done

- Commit: not made. `bun scripts/verify.ts --fast` exits non-zero at the format step. The only file it flags is `e2e/shots/routes.ts`, an untracked file that another worker owns (last written 17:10). My files pass. Once that file is formatted or removed, verify should pass and the commit can go in. The message is `feat(landing): link the live web apps`, with these files and nothing else: the six files above, this report and the two screenshots.
- Push: not done, as asked.
- Other apps, packages, .github and android folders: not touched.
- Dirty files from the other worker (`.kiro/steering/product.md`, `e2e/shots/shots.config.ts`, and the untracked screen captures) are not staged.

Risk: the Netlify URLs are from the owner's message. I checked only that the owner reported HTTP 200, not the pages myself.

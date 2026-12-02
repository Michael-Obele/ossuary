# UI rounds, motion and accessibility (T16, T17)

Date: 2026-12-02. Commits are local, not pushed.

## Commits

| Commit | What |
| --- | --- |
| `71ab12d` | `style: set heading weight and line height in both apps` (round 1) |
| `d7f54c6` | `feat(kit): move focus to the step heading on the start and sync screens` |
| `16f6e0f` | `test(e2e): add axe checks on the first-run screens at 390 px and 200 percent` |
| `c4ace2c` | `style(visits,tally): rule the list rows instead of boxing them` (round 2) |
| `7717bbf` | `test(e2e): check reduced motion on the success card and add route pictures` |

## Rounds

Pictures are in `.kiro/reports/ui-rounds/<round>/`, one file per route, at 390 and 1280 px, light and dark. Each round covers every route the apps have, with demo data loaded.

- **Round 0 (baseline):** `.kiro/reports/ui-rounds/ui0/` (64 files, first-run screens). Welcome, demo list, sync and card screens. Visits welcome and the Visits card after two passes read clearly.
- **Round 1 (heading type):** `.kiro/reports/ui-rounds/r1/` (60 files, every route). Change: `h1` and `h2` weight 600, line height 1.2, slight negative tracking, in both apps. Review: the Visits and Tally lists used boxed cards, which the brief rules out (section 8.2 notebook rules, section 8.3 ledger rules).
- **Round 2 (ruled rows):** `.kiro/reports/ui-rounds/r2/` (64 files). Change: the Visits patient rows and the Tally customer rows use a bottom rule, and the Tally list has a top rule. Review: both lists read as a notebook or ledger. Contrast is unchanged. Nothing else was worth changing.
- **Round 3 (review only):** `.kiro/reports/ui-rounds/r3/` (64 files). No code change since round 2. Reviewed the Visits patient page and the Tally new-entry form at 390 px. Both read clearly. Stopped, because the round found nothing worth changing.

Not changed by design: the Tally money card (already has the ledger rule above the total and tabular figures), the Visits welcome card, and the Tally entry form.

## Motion (T16)

- The success card animation is CSS in the kit, not sv-animations. No new motion library was added, so the sizes did not move.
- Reduced motion: `e2e/reduced-motion.spec.ts` emulates `reducedMotion: 'reduce'`, runs the two-device flow, and checks `document.getAnimations().length === 0` on the success card. Both apps pass.
- The check can fail: the same spec with motion allowed finds 3 running animations in Visits. Tally runs none, which matches its quiet money screens.

## Accessibility (T17)

- `e2e/a11y-axe.spec.ts` runs `@axe-core/playwright` (4.14.1, devDependency). It checks Welcome, Start, each join door (paste, type, scan), the sync screen after joining, and the success card after one direction.
- Each step runs at 390 px and at 195 px. The 195 px width is a stand-in for 200 percent zoom, not browser zoom.
- Only serious and critical findings fail. The run found none on any step, in either app.
- Focus moves to the step heading: the start form heading (`#start-title`) and the sync heading (`#sync-title`). The sync heading uses a `{#key}` block so it mounts again on each state change.
- The earlier focus failure was a test bug, not an app bug. The start form is already open when `/circle` loads, so clicking its own toggle creates no new step. The click correctly moved focus to the button. The spec now checks focus after load.
- The focus helper runs the focus call straight away. The 50 ms and two-frame delays I tried earlier were not needed.

## Tests and sizes

- `bun scripts/verify.ts --fast`: exit 0 on each commit.
- Full e2e on ports 5191 and 5192 (`bunx playwright test e2e/*.spec.ts`): 35 passed, 0 failed. That includes the 4 axe tests and the 2 reduced-motion tests. Existing console, other-origin and cookie checks are unchanged.
- `bun scripts/sizes.ts`: no budget miss (Visits, Tally and landing are under their budgets). Visits first load was 113.0 KB gzip against 200 KB, and Tally 89.2 KB.

## Not done or not checked

- A real phone, a real camera, and a real Android build. Nothing here was run on a device.
- Routes captured with demo data only. Real data sizes were not tested.
- The visual rounds were reviewed by eye from screenshots. No design-critique tool or external reviewer was run.
- The brief asked for a "Focus moves to the heading on each step" check on the circle created step. It is not covered: only the start form and the sync steps are checked.
- Uncommitted: the pictures and this report, if you do not want them in git.

## Process note

Commit `71ab12d` ran in the same command as a fast verify that then failed. The failure was in uncommitted kit files, and the commit contained only the two CSS files. I did not amend it. Later commits each ran verify first with `&&`.

## Risks

- The `{#key}` on the sync heading remounts the heading on each sync state change. Screen reader users will hear the new step title each time. This is intended, but nobody has tested it with a screen reader.
- The 195 px check approximates 200 percent zoom and is not the same as browser zoom.

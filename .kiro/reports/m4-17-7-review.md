# M4 review (task 17.7): Visits app against its requirements

Read only. I read the code in `apps/visits`, the six reports m4-17-1 to m4-17-6, and the specs. I ran `bun test apps/visits` once: 21 pass, 0 fail. I did not start a browser or a server. So "proven" below means a passing test, or a screen I read in code that a report also saw in a browser run. A screen check by hand is called "seen in report 17.6".

## Verdict in short

Gate M4 has two real gaps and several partial rows.

Not proven:
- Visits 6.3: the app is installable and loads offline. There is no web manifest and no service worker anywhere in `apps/visits`. `static/` holds only `robots.txt`. No report claims otherwise, but nothing tests it.
- Full-build 14.6 and 21.9: bundle sizes are not in `.kiro/evidence.md`. They are only in `m4-17-6.md`. The precache limit (1.5 MB) cannot be checked because there is no precache.

Partly proven (details in the table): 1.6, 2.5, 4.3, 5.1, 5.3, 6.1, 14.3, 14.4, 21.1, 21.5.

## Table: visits-app requirements

| Req | What proves it | Verdict |
| --- | --- | --- |
| 1.1 list rows, newest activity first | `PatientRow.svelte`, `records.ts` `sortByActivity`; `test/patient-form.test.ts` "list sorts by newest non-voided visit"; screen seen in 17.6 | proven |
| 1.2 search name or village, case and accents | `rules.ts` `searchPatients`; `test/rules.test.ts` property 5 and accent test; input bound live on `/` | proven |
| 1.3 Follow up filter | `rules.ts` `followUpKeys`; property 4; toggle on `/` | proven |
| 1.4 empty list text and two buttons | `+page.svelte` `Empty` with "Add patient" and `DemoControls`; seen in 17.6 | proven |
| 1.5 add patient, field errors, keep typed values | `PatientForm.svelte`, `patient-form.ts`; `test/patient-form.test.ts` (errors per field, age round trip). The form's `aria-describedby` and kept values are code only | proven for rules, partly for the screen. Counted as proven. |
| 1.6 "Updated on another device" | `PatientEditor.svelte` line 88 uses `ossuary.isChanged` plus a value compare. No test. No two-device run. The e2e folder is empty | partly proven |
| 2.1 visit form fields, 8 toggles, 160 byte counter, refer | `VisitForm.svelte`; `test/visit-immutable.test.ts` "visit form" test | proven |
| 2.2 MUAC only 6 to 59 months, live band with word and icon | `rules.ts`; property 1 and edge test; `MuacBadge.svelte` (icon plus word) | proven |
| 2.3 "High temperature" at 38.0 or more in form and row | `highTemp` tested at the edge; `TempFlag` used in `VisitForm` and `VisitRow` | proven |
| 2.4 visits newest first, void with confirm, voided greyed with "Voided" | `VisitRow.svelte` dialog; `visits.ts`; property 3; list order test. Greyed uses `opacity-60`, whose contrast no test checks | proven, with a contrast risk |
| 2.5 saved message returns to patient page and is announced | `visits/new` sends page state, patient page shows `role="status"` "Visit saved." The status element appears together with its text, and many screen readers skip that. No screen reader run. The message is lost on reload | partly proven |
| 2.6 visit immutable | `collections.ts` `immutable: true`; property 3 with a real `Replica` (100 runs); no edit control in `VisitRow` | proven |
| 3.1 load demo: 24 patients, 60 visits, real ops, banner | `demo.ts`; `test/demo.test.ts` (counts, real replica write); `demo-state.svelte.ts`; seen in 17.6 | proven |
| 3.2 deterministic and valid | Property 2 (15 runs). Schema check uses `v.partial`, so a missing required field would pass | proven, weak on required fields |
| 3.3 remove only demo records | `demo-state.svelte.ts` removes saved keys. The test removes all records it wrote itself, not the keys saved by the app. Keys live in `localStorage`, not in the replica (a stated shortcut). A second device never learns the keys | partly proven |
| 3.4 banner on every screen while demo mode or no real data | One banner in `+layout.svelte`. Logic: demo flag on, or every patient is a demo key. On a device that received demo patients by sync, the flag is off and the keys are unknown, so the banner would vanish while the data is demo data. No test | partly proven |
| 4.1 kit `/circle`, `/join`, `/sync` | The three routes mount `PairScreen`, `JoinHandler`, `SyncScreen`; seen in 17.6 | proven |
| 4.2 `/sync` with no circle: one sentence and a link | `NoCircle.svelte` used on `/sync`; seen in 17.6 | proven |
| 4.3 nav: four items, Sync carries the status badge | `AppNav.svelte` has four items. The badge sits inside the Sync item only from 768 px. On phones the badge is in the page header, not on the Sync item | partly proven |
| 5.1 Settings: device name, SMS number, demo, install help | SMS number, demo and install help exist. The device name is shown but cannot be set (17.5 says so; the kit has no rename). SMS number is saved but nothing reads it yet | partly proven |
| 5.2 About statements | `about/+page.svelte` has every item: stored, encrypted, not encrypted, nothing leaves, not a medical device, licence, build id, storage result, incomplete count, "Built on Ossuary". No test. The threat model link points to a GitHub URL that may not exist | proven by code read |
| 5.3 `/lab` renders `NetworkWeather` | Placeholder text only. Full-build 14.2 allows this until M6 | partly proven (allowed) |
| 6.1 loading, empty, error on every screen | List, patient, new visit: all three states in code. `/patients/new` has no loading or error state beyond save error. `/sync`, `/circle`, `/join`, `/about`, `/lab`, `/settings` rely on the kit or have none. Report 17.6 saw empty and filled states only. It did not see error states | partly proven |
| 6.2 accessibility floor, contrast test | `test/contrast.test.ts` (light and dark, 4.5 and 3). Labels, `aria-describedby`, `lang="en"` read in code. No keyboard or screen reader run | partly proven. Contrast: proven. |
| 6.3 installable, offline after first visit, JS budget | No manifest, no service worker, no precache. JS about 148 KB gzip in total (17.6), under 200 KB | **not proven** |

## Table: full-build Requirement 14

| Req | What proves it | Verdict |
| --- | --- | --- |
| 14.1 every visits-app requirement | See the table above | partly proven |
| 14.2 all ten screens exist | Ten route files exist. `/lab` is a placeholder, which is allowed | proven |
| 14.3 each screen in empty, error and filled state | Only the list and patient screens have all three in code. 17.6 shows empty and filled, with no error states | partly proven |
| 14.4 demo loads in under 1 second | 17.6 measured 876, 876 and 877 ms in headless Chromium. Margin is about 120 ms. No test holds it, and a slower phone is unchecked | partly proven |
| 14.5 svelte-check, Prettier, ESLint, tests, build | 17.6 table shows exit 0 for each. I re-ran `bun test apps/visits`: 21 pass. I did not re-run the others | proven (tests re-run by me) |
| 14.6 bundle sizes in evidence, suggested commit message in progress | Sizes are in `m4-17-6.md`, not in `evidence.md`. No `feat(visits)` line in `progress.md` | **not proven** |

## Table: requirements 20.6 to 20.8 and 21.1 to 21.3

| Req | What proves it | Verdict |
| --- | --- | --- |
| 20.6 About states stored, encrypted, not encrypted, nothing leaves, iOS not supported, threat model link | All present in `about/+page.svelte`. Link target is unchecked | proven by code read |
| 20.7 demo line on every screen | Same as 3.4. Line text is exact ("Demo data only." plus "Not for real patients.") | partly proven |
| 20.8 Settings says skeleton demo, not a medical device | `settings/+page.svelte` line 33 to 35 | proven |
| 21.1 states: loading after 200 ms, empty, error, partial sync, clock drift, disabled, overlong, success | Loading after 200 ms is in `delayed.svelte.ts`. Overlong (notes counter), disabled (save button) and success exist. Partial sync and clock drift come from the kit and were not seen in the Visits screens | partly proven |
| 21.2 plain words, no CRDT, HLC, vector, op | Search of `apps/visits/src` finds none in user text (one code comment says "ops"). Test `plain-words` is in the kit only | proven by search |
| 21.3 accessibility floor | Same as 6.2 | partly proven |

Also checked and found short: 21.5 asks for a two-column master and detail layout from 768 px, and design.md says the patient page opens beside the list. `+layout.svelte` holds one column, `max-w-3xl`. Not built. Verdict: not proven for that clause. Touch targets and the left rail are built.

## Report claims checked against code

| Report | Claim | Result |
| --- | --- | --- |
| 17.1 | Properties 1, 4, 5 at 200 runs | True for the rules tests. |
| 17.1 | Remove the lint disable in `AppNav.svelte` when 5.1 and 5.2 land | Not done. The disable and its stale comment are still there. Low risk. |
| 17.2 | "Load demo data" links to `/settings` | Fixed later: `DemoControls` is in the empty state. |
| 17.2 | An emptied phone is not saved | True, but the form still says "Saved." |
| 17.3 | Property 3 uses a real `Replica` | True. |
| 17.4 | Fallback name list used, no faker in the build | True in `demo.ts`. `@faker-js/faker` is still a dependency. |
| 17.4 | Evidence for chunk size left to the conductor | Still missing from `evidence.md`. |
| 17.5 | Tokens changed to pass 3:1 | Test passes now (21 pass). |
| 17.5 | 5.5 was a read of the code | True. The task box says it was checked by hand through Playwright. It was not. |
| 17.6 | All checks exit 0, demo load under 1 s | Consistent with what I re-ran and read. The timing margin is thin. |

## Failing rows, in plain words

1. Visits 6.3. The app cannot be installed and cannot start offline, because it has no manifest and no service worker. Offline use is the whole point of the product.
2. Full-build 14.6. The bundle sizes and the suggested commit line are not in the files the requirement names.
3. Visits 21.5 (two columns). The wide layout is one column.
4. Visits 3.4 and 3.3. Demo mode is remembered in `localStorage`. A second device that gets demo data by sync cannot show the banner or remove the demo records.

## Not checked

Real phone, camera, screen reader, keyboard-only run, dark mode by eye, slow device timing, error states in a browser, the two-device e2e (the e2e folder is empty), the GitHub link target.

# M5 Tally close (task 19.8)

Date: 2026-11-27. Run from /home/node/Documents/GitHub/ossuary.
Result: Gate M5 closed. The build passed (exit 0). No source under apps/ or packages/ was edited. Nothing was committed, pushed or deployed.

## Commands and exit codes

| # | Command | Exit | Result |
| --- | --- | --- | --- |
| 1 | `bun run --filter tally build` | 0 | Built. Adapter-static wrote the site. |
| 2 | `find` and `gzip -9` over `apps/tally/.svelte-kit/output/client/_app/immutable` (sum of `.js` and `.css` files) | 0 | Sizes below. |
| 3 | `grep` for em and en dashes in the new text of `.kiro/evidence.md` | 0 | None. |

## Tally bundle sizes (client output, from command 1)

| Asset | Files | Raw | Gzip |
| --- | --- | --- | --- |
| JavaScript | 39 | 427194 bytes (427.19 kB) | 154370 bytes (154.37 kB) |
| CSS | 2 | 45969 bytes (45.97 kB) | 8575 bytes (8.58 kB) |

The JavaScript total matches the sum of Vite's per-chunk log in command 1. Gzip was measured with `gzip -9`. Vite's gzip column can differ a little.

The 19.6 report (`m5-19-6.md`) gave 436.57 kB raw and 156.23 kB gzip. That build came before the two review fixes, so these figures replace it.

## What was done, in order

1. Build run and sizes recorded (command 1 and 2).
2. Appended a "Gate M5, task 19.8" section to `.kiro/evidence.md`. It has the sizes, the agents, tasks done and retried, the review rows left for M7, the kit change, the open Visits parity item, and the property and hook counts.
3. Gate M5 marked passed in `.kiro/progress.md`. The current milestone and last finished task lines now name Gate M5. The suggested commit subject `feat(tally): ledger, entries, customers and demo` (48 characters) is added as a Gate M5 line and in the pending commits list. The existing lines are kept.
4. Ticked tally-app tasks 6.1 and 6.2 in `.kiro/specs/tally-app/tasks.md`.
   - 6.1 is backed by `m5-19-6.md`, which shows svelte-check, Prettier, ESLint, `bun test apps/tally` and the build all exit 0.
   - 6.2 is backed by step 3 of this report.
   - Group 6 has no separate box of its own. Groups 1 to 5 also keep their header boxes unticked, so the headers were left as they were.

## Review fixes confirmed in source

- Today empty state: `apps/tally/src/lib/components/DemoControls.svelte` shows "Load demo data" when there are no records, and `apps/tally/src/routes/+page.svelte` renders it in the empty branch.
- Settings device name: `apps/tally/src/routes/settings/+page.svelte` has an editable field and "Save name", which calls `renameDevice`.
- The kit change is `renameDevice` in `packages/kit/src/ossuary.svelte.ts` (line 271). The brief allowed it.

## M5 browser gaps closed (`m5-browser-tally.md`)

- Entry flow: credit sale, void, and overpayment dialog.
- Filled routes at 375 px and 1280 px: no horizontal overflow.
- Device name saved and kept after reload.
- Demo load: 98 ms.

## Left open

- Review rows for M7 (release-finish task 1.1): installable and offline for both apps. Neither app has a web manifest or a service worker, and `@vite-pwa/sveltekit` is not wired. The About page says "Works offline", which is not true yet. The install prompt button (`docs/ux.md` section 8) is also M7.
- Visits Settings device name is still read only. Parity is parked until after Tally.
- `docs/data-model.md` names the `_circle` key `main`. The code uses `000000000000`.
- Browser checks not run: dark mode, contrast in the browser, screenshot review, "Save payment anyway", floating Add entry overlap at 375 px, and the Net formula against the code.
- Property test counterexamples: none recorded in the M5 reports.
- Hook firings: none recorded in M5.

## Suggested commit

`feat(tally): ledger, entries, customers and demo`

Not committed. Michael commits.

## Skipped and risk

Skipped: the svelte-check, Prettier, ESLint and test reruns in this step. They are in `m5-19-6.md` and were not repeated here. Risk: the About page says the app works offline, and it does not yet. This is tracked as an M7 item.

# M5 Tally browser pass

Date: 2026-11-27. Run from /home/node/Documents/GitHub/ossuary.
Result: all 8 steps passed in the browser. No source, tests, tasks.md, evidence.md or progress.md was edited. Nothing was committed, pushed or deployed.

## Commands used

Build and preview (preview started by this session on port 5182, stopped afterwards, curl after stop returned 000):

```
cd /home/node/Documents/GitHub/ossuary/apps/tally && bun run build
cd /home/node/Documents/GitHub/ossuary/apps/tally && bunx vite preview --port 5182 --strictPort --host 127.0.0.1
```

Browser script, kept in /tmp (outside the repo). It uses the cached Chromium 156 binary at `/home/node/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome` and the `@playwright/test` package from the repo:

```
cd /tmp && bun /tmp/m5-tally-browser.mjs
```

Raw results: /tmp/m5-tally-results.json. Run log: /tmp/m5-tally-run.log.

The build wrote apps/tally/build, which is in .gitignore (apps/tally/.gitignore line 9).

## Steps

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 0 | Circle created on /circle (name "Browser check circle", device "Test phone") | Pass | Needed so the entry and settings screens work |
| 1a | Credit sale of 1500 for customer "Test Customer" saved from /entries/new | Pass | Redirected to /. Today shows "Credit sale, Test Customer", amount ₦1,500.00, Credit given ₦1,500.00, Cash in ₦0.00, Expenses ₦0.00, Net ₦0.00 |
| 1b | Void that entry and confirm | Pass | Row shows the Voided badge and carries the opacity-60 class (greyed) |
| 1c | Payment of 500 for the same customer, who owes 0 after the void | Pass | Overpayment dialog: "This is more than Test Customer owes". I chose "Change amount", so nothing was saved |
| 5 | Load demo data (Settings, 1280 px) | Pass | 98 ms from click to "demo records on this device." text |
| 3 | Filled routes at 1280 px | Pass | 6 routes, see table below |
| 4 | Device name edit: "Pixel Check", Save name, reload | Pass | Field still shows "Pixel Check" after reload |
| 2 | Filled routes at 375 px | Pass | 6 routes, see table below |

Step 1 was run on a circle with no demo data. The demo load (step 5) ran after step 1.

## Routes at 375 px and 1280 px (demo data loaded)

| Route | 375 px: no horizontal overflow | 375 px: bottom bar | 1280 px: no horizontal overflow | 1280 px: nav |
| --- | --- | --- | --- | --- |
| / | Yes (scrollWidth 375 = clientWidth 375) | Visible, top 755, bottom 812 of 812 | Yes (1280 = 1280) | Left sidebar, full height |
| /customers | Yes | Visible, top 755, bottom 812 | Yes | Sidebar |
| /customers/[id] (first customer) | Yes | Visible, top 755, bottom 812 | Yes | Sidebar |
| /entries/new | Yes | Visible, top 755, bottom 812 | Yes | Sidebar |
| /settings | Yes | Visible, top 755, bottom 812 | Yes | Sidebar |
| /about | Yes | Visible, top 755, bottom 812 | Yes | Sidebar |

Overflow was measured as document scrollWidth against clientWidth. It does not catch content that is clipped inside its own scrolling box.

## Console errors

- 1280 px run, all routes and steps: one error, a 404 for http://127.0.0.1:5182/favicon.ico. This is the favicon 404 and was excluded.
- Any other console error or page error: none.
- 375 px run: none.

## Not checked

- Screenshots and visual review. No images were taken.
- Overlap between the floating "Add entry" button on Today and the bottom bar at 375 px.
- Contrast and dark mode.
- The Today totals after the void. I read them only after the save, before the void.
- The meaning of the "Net" total. It shows ₦0.00 after a credit sale, which fits a net-of-cash formula. I did not check the formula in the code.
- Clicking through the overpayment "Save payment anyway" path.

## Risk

The browser run used a fresh profile. It does not prove behavior on a real phone or on Chrome on Android.

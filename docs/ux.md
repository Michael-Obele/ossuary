
# UX and product completeness

Design is 20% of the score and its question is "a complete, coherent product experience, not just a technical proof of concept". This file lists every screen, every state, and the finish a builder must reach. It follows the whole-product lanes: surfaces, states, copy, craft, accessibility, performance, platform, legal.

## 1. Who and what

| | Visits | Tally |
| --- | --- | --- |
| Person | A community health worker with one phone and a supervisor with a tablet | A market trader with one phone, sometimes a helper with another |
| Job | Record who was seen, what was measured, who needs follow up; hand the day's records to the supervisor | Record every sale, credit and payment; know who owes what; hand the books to a second phone |
| Worst moment it must survive | No signal for days | A phone is lost or the app is deleted |
| Voice | Calm, plain, short. Numbers first. | Direct, friendly, short. Money in big type. |

## 2. Screens, one job each

| Screen | Job | Done when the person can |
| --- | --- | --- |
| Visits `/` | Find a patient, see who needs follow up | search by name or village, filter "Follow up", tap a row |
| Visits `/patients/new` | Add a patient | save with name, sex, age, village |
| Visits `/patients/[id]` | See one patient's history | read visits newest first, start a new visit, edit profile fields |
| Visits `/visits/new?patient=` | Record a visit | enter weight and temperature, tick symptoms, see MUAC band and temperature flag live, save |
| Tally `/` | Know today | see cash in, credit given, expenses, net; add an entry in two taps |
| Tally `/customers` | See who owes | scan a list sorted by amount owed, search |
| Tally `/customers/[id]` | One customer's account | see balance, history, "Receive payment" |
| Tally `/entries/new` | Record money | choose type, type an amount, optional item and customer, save |
| Tally `/circle` | Circle tab: add another device | create or join a circle, see devices and last seen, leave |
| `/sync` | Share records with a nearby device | finish one exchange by QR, file or text, and read the summary |
| `/circle` | Create or join a circle, see devices | create, show pairing QR, see the device list and last seen, leave |
| `/join` | Open from a pairing link | confirm joining, land on `/sync` |
| `/settings` | Device name, SMS number, demo data, install help, currency (Tally) | change each and see it saved |
| `/about` | What this is | read what is stored, what is encrypted, what is not, licence, "Built on Ossuary" |
| `/lab` | Show the skeleton at work | change drop, duplicate and reorder; watch two devices converge |

### 2.1 First run and the sync card

- **Welcome.** With no circle, `/` shows one card, at most 28rem wide: the app name, one sentence, three plain lines, the buttons "Start a circle" and "Join a circle", and the link "Try it alone first". It lives in each app (`Welcome.svelte`). The words live in the kit (`WELCOME` in `demo-mode.ts`).
- **Still first frame.** Each `app.html` draws the app name and a quiet bar in the theme colours before any script runs. The app removes it once it can draw its own screen, or after 6 seconds. A test compares its colours with the tokens in `layout.css`. With scripts off, the page shows the name and "needs JavaScript".
- **Try it alone.** Demo mode is not a circle. Its records live in a second local store, so the real store never holds them (`docs/protocol.md` section 7). Leaving it needs the typed word `demo` and empties that second store. The banner "Demo data only" shows on every screen while it runs.
- **Sync actions.** Named by outcome: "Get records from another device" and "Send my records to another device". The highlighted one is Get after joining or with no records, otherwise Send. After one direction the other one is highlighted and the card offers "Now do the other direction".
- **Sync card.** Two chips (this device, other device), a line between them with the direction, and "Added N changes. M were already here." The line "Both devices have the same records." shows only after the second direction, within an hour of the first, with nothing left out, in a circle of exactly two devices. A response does not name its sender, so with three or more devices a device cannot tell that both directions were with the same one, and the line stays hidden. The last finished direction of each kind is kept in the store's meta table (`ossuary.exchange`), so a reload keeps it, and leaving the circle clears it. Visits draws the line between the chips over 600 ms. Tally stays still and shows its totals for today beside it. Both are still under `prefers-reduced-motion`. The motion is CSS only, in the kit.

## 3. States every screen must have

| State | Rule |
| --- | --- |
| Loading | Skeleton blocks for lists, shown only after 200 ms. Local data is fast; do not flash. |
| Empty | A sentence and one button, never a blank page. Example: "No patients yet. Add the first one." plus a second button "Load demo data". |
| Error | Say what happened, what is safe, what to do. Never show a stack trace. Example: "That code is for a different circle. Nothing was changed." |
| Offline | Nothing to show; the app is offline by design. The footer shows "Works offline" only on the About screen. |
| Partial sync | "Got 2 of 3 parts. Keep the camera on the code." with a grid of which parts are in. |
| Clock drift | "Mia's tablet clock is 3 days ahead. Its changes were not applied. Fix the clock, then sync again." |
| Disabled | Buttons that cannot act say why in a line under them. |
| Overlong | Names and notes wrap to 2 lines then clip with the full text on the detail screen. |
| Success | Sync summary: "Added 12 changes (3 patients, 9 visits). 40 were already here." |

## 4. Design tokens and look

Each app has its own palette; both share structure. Use OKLCH values in CSS variables, mapped in `@theme inline`. Light is default; dark follows `prefers-color-scheme` through a `.dark` class set by a tiny inline script in `app.html`.

| Token | Visits light | Visits dark | Tally light | Tally dark |
| --- | --- | --- | --- | --- |
| `--background` | oklch(0.985 0.004 190) | oklch(0.19 0.01 200) | oklch(0.985 0.006 85) | oklch(0.2 0.01 70) |
| `--foreground` | oklch(0.22 0.02 200) | oklch(0.95 0.005 190) | oklch(0.24 0.02 70) | oklch(0.95 0.008 85) |
| `--primary` | oklch(0.46 0.09 195) | oklch(0.78 0.1 190) | oklch(0.5 0.12 65) | oklch(0.8 0.13 80) |
| `--primary-foreground` | oklch(0.99 0 0) | oklch(0.2 0.02 200) | oklch(0.99 0 0) | oklch(0.22 0.03 70) |
| `--muted-foreground` | oklch(0.48 0.02 200) | oklch(0.74 0.02 190) | oklch(0.48 0.03 70) | oklch(0.75 0.03 85) |
| `--destructive` | oklch(0.52 0.18 25) | oklch(0.72 0.17 25) | same | same |
| `--warning` | oklch(0.55 0.13 70) | oklch(0.8 0.14 80) | n/a | n/a |

These are starting values. The builder must also define `--card`, `--popover`, `--secondary`, `--accent`, `--border`, `--input`, `--ring`, `--radius` (0.625rem), and `--chart-1` to `--chart-5` as shadcn-svelte components expect, and map every one in `@theme inline` as `--color-<name>: var(--<name>)`.

- **Contrast is tested.** A unit test converts each foreground and background pair to sRGB and asserts at least 4.5:1 for text and 3:1 for borders and focus rings, in light and dark. If a pair fails, change lightness until it passes, never the threshold.
- Type: system font stack (`ui-sans-serif, system-ui, sans-serif`), no web fonts, so nothing downloads. Body 16 px. Numbers in `tabular-nums`. Money and key readings 28 px or larger.
- Layout: single column on phones, a two-column master/detail layout from 768 px up (the Redmi Pad SE is the test device). Bottom navigation on phones (4 items), left rail from 768 px.
- Touch targets at least 44 by 44 px. Primary action sits in the thumb zone (bottom).
- Motion: only to show state (QR progress ring, new-row highlight), 150 to 200 ms, off under `prefers-reduced-motion`.
- **Signature:** the sync screen's part grid. Each received QR part is a small tile that fills in "bone white" as it arrives. It is the one distinctive visual, and it is useful.
- The Halloween tie lives in the **Lab** and in names only: the Lab uses a near-black background, monospace labels, and bone-white packet tiles. The two apps stay plain and professional.
- Icons: `@lucide/svelte`, installed by the shadcn CLI. No emoji in the UI.

## 5. Copy rules

Plain words, short sentences, no jargon on user screens (no "CRDT", "HLC", "vector", "op"). Say "changes", "devices", "circle", "nearby device". Error messages follow: what happened, what is safe, what to do. The README and Lab may use the technical words.

## 6. Accessibility floor (WCAG 2.2 AA)

Labelled inputs with visible labels; errors tied to inputs with `aria-describedby`; visible focus; logical tab order; the QR loop has a text alternative ("Sending part 2 of 4"); the scanner has a manual fallback (paste or pick a file); live regions announce sync progress; colour is never the only signal (MUAC band and temperature have words and icons); `lang="en"`; zoom to 200% without loss.

## 7. Performance budget

| Metric | Budget |
| --- | --- |
| First load JS per app route, gzip | 200 KB or less excluding lazy chunks |
| Lazy chunks | scanner ponyfill (zxing wasm) and demo data load only on use |
| Precache total | 1.5 MB or less per app |
| Cold start to interactive on the Redmi Note 10S | under 3 s on the second visit (service worker warm) |

Check sizes from the build output and record them in `.kiro/evidence.md`.

## 8. PWA and platform

- Manifest per app: `name`, `short_name`, `start_url` `/`, `scope` `/`, `display` `standalone`, `theme_color` from the palette, `background_color`, icons 192 and 512 (both `any` and `maskable`). `lang` en.
- Service worker via `@vite-pwa/sveltekit`: `registerType: 'autoUpdate'`, precache the build, navigation fallback `index.html`. Do not cache cross-origin requests; there are none.
- Call `navigator.storage.persist()` after the first successful save and show the result on the About screen.
- Install help in Settings: the browser install prompt button when `beforeinstallprompt` fires, plain steps otherwise.
- Android Chrome is the target. iOS is not supported and the About screen says so.
- Icons: `scripts/make-icons.ts` renders PNGs from one SVG per app using `sharp`.

## 9. Privacy and legal

- No analytics, no network calls after load, no accounts, no cookies. State this on About.
- State what is encrypted (packets in transit) and what is not (data on the phone). Link `docs/threat-model.md`.
- Visits shows the demo-data line and says it is not a medical device. Nobody types real patient data into a hackathon demo.
- MIT licence; `THIRD_PARTY.md` lists runtime dependencies and their licences (generate with a script from `package.json`s).

## 10. Support loop

None, by design. About shows the repo URL for issues.


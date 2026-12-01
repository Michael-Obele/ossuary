# Implementation Plan

Agent: `ui-builder`. Milestones M7 and M8.

- [ ] 1. PWA
  - [ ] 1.1 Add the manifest, service worker config, build id and `_redirects` to both apps.
    - _Requirements: 1.1, 1.2, 1.4, 1.5_
  - [ ] 1.2 `apps/*/static/icon.svg` and `scripts/make-icons.ts`; generate and commit the PNGs.
    - _Requirements: 2.1, 2.2_
  - [ ] 1.3 Offline check in Playwright for every route.
    - **Property 2**
    - **Validates: Requirements 1.3**
- [ ] 2. Browser test
  - [ ] 2.1 `playwright.config.ts` with `webServer` for both previews; `e2e/two-devices.spec.ts` for Visits and Tally.
    - **Property 3**
    - **Validates: Requirements 3.1 to 3.5**
  - [ ] 2.2 Accessibility-tree checks for labels and names.
    - _Requirements: 4.3_
- [ ] 3. Budgets
  - [ ] 3.1 Contrast test for both apps and both themes; fix tokens until green.
    - **Property 1**
    - **Validates: Requirements 4.2**
  - [ ] 3.2 `scripts/sizes.ts`; record sizes in `.kiro/evidence.md`; list misses with reasons.
    - _Requirements: 4.1_
- [ ] 4. Documents
  - [ ] 4.1 `THIRD_PARTY.md` script and output.
    - _Requirements: 5.3_
  - [ ] 4.2 `README.md` from the plan's `submission.md` section 4 and `.kiro/evidence.md`.
    - _Requirements: 5.1_
  - [ ] 4.3 `docs/kiro-write-up.md` from the plan's `kiro-usage.md` and `.kiro/evidence.md`; remove any claim without evidence.
    - _Requirements: 5.2_
  - [ ] 4.4 Confirm `LICENSE` and that `.gitignore` does not mention `.kiro`.
    - _Requirements: 5.4_
- [ ] 5. Gate and final report
  - [ ] 5.1 `bun run verify` (full) green.
  - [ ] 5.2 Write the final report in `.kiro/progress.md`: what was built, what was cut, UNKNOWNs still open (SMS from the installed PWA, scan rates), and the commands for Michael.

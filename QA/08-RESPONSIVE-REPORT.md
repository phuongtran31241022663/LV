# Responsive Report

> **Cập nhật:** 21/12/2026 · **Phase:** Post-Phase 13 runtime verification · **Chế độ:** Playwright Chromium

## E2E and visual regression evidence

- Ran the complete Playwright suite on locally installed Chromium `@playwright/test 1.66.1`: **72 tests, 9 passed, 63 failed**. The failures are 60 missing, unapproved visual baselines and three real 44 px touch-target assertions; no scenario/navigation selector failures remained.
- All 60 actual screenshots are retained under `test-results/`. There is no expected/diff image because no baseline has been approved. `updateSnapshots: "none"` prevents automatic baseline creation; do not use `--update-snapshots` until the owner approves the UI.
- Runtime assertions: drawer focus/trap/Esc/restore **PASS 3/3** (320/375/768 px); horizontal overflow **PASS 5/5** (all requested widths); touch target **FAIL 3/3** mobile widths.
- The local Docker CLI could not reach the Docker Desktop engine, so Docker image execution is **BLOCKED / NOT TESTED**. CI and `e2e:docker` are configured for `mcr.microsoft.com/playwright:v1.66.1-noble`; this local run is not evidence that the container path works.

## Viewport matrix

| Viewport | Screenshot scenarios | Horizontal overflow | Touch targets | Drawer focus |
|---:|---|---|---|---|
| 320 px | BLOCKED — baseline not approved; actual retained | PASS | FAIL — day buttons 26×28 px; event button width 26 px | PASS |
| 375 px | BLOCKED — baseline not approved; actual retained | PASS | FAIL — day buttons 28×28 px; event button width 34 px | PASS |
| 768 px | BLOCKED — baseline not approved; actual retained | PASS | FAIL — day buttons 28×28 px | PASS |
| 1024 px | BLOCKED — baseline not approved; actual retained | PASS | n/a (desktop emulation) | n/a |
| 1440 px | BLOCKED — baseline not approved; actual retained | PASS | n/a (desktop emulation) | n/a |

Screenshots cover calendar Month/Week/Day, event create/edit, custom recurrence, desktop sidebar/mobile drawer, Settings with idle/syncing/error/success states, and offline status. Sync screens use a mocked GIS token and Drive HTTP adapter.

## Static responsive evidence

- `body` uses `min-width: 320px`; header wraps below `md`; Sidebar changes at `lg` and limits narrow drawer to `85vw` (`src/components/Sidebar.tsx`).
- Forms use `sm:grid-cols-2`, dialogs use `w-[calc(100%-32px)] max-w-lg`, and calendar week has an explicit horizontal scroll region.
- Touch-specific classes (`pointer-coarse:h-11`, `.icon-btn` 44px on coarse pointer) are present, but calendar month date/event buttons do not meet the requested 44 px target; tracked as QA-020.
- `overflow-hidden` on body and hidden scrollbars make visible overflow hard to detect without runtime measurement; the week grid explicitly restores a visible thin scrollbar.

## Responsive risks to verify

1. Raise calendar month day and event touch targets to 44 px (QA-020).
2. Review/approve the first set of visual baselines; rerun comparison inside the pinned Docker image.
3. Sidebar desktop width transition/reflow at 1024 px.
4. Text scaling/forced colors and horizontal overflow when browser font size is increased.

## Conclusion

Drawer keyboard behavior and horizontal overflow have runtime evidence and pass. Visual comparison is **BLOCKED** pending owner-reviewed baselines and successful Docker execution; mobile touch target acceptance **FAILS** and remains open under QA-020. Do not mark the visual suite PASS from this run.

## Definition of Done

- Required viewport list covered: **PASS** — 320, 375, 768, 1024, 1440.
- Runtime overflow: **PASS** — 5/5.
- Drawer focus entry/trap/Esc/restore: **PASS** — 3/3; QA-016 `Verified`.
- Touch target >=44 px: **FAIL** — 3/3 mobile widths; QA-020 `Open`.
- Screenshot baseline comparisons: **BLOCKED** — no owner-approved baseline; actuals retained.
- Docker image execution: **BLOCKED / NOT TESTED** — local daemon unavailable.

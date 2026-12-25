# Functional Test Cases

> **Cập nhật:** 21/12/2026 · **Phase:** 12 · **Chế độ:** REMEDIATION UPDATE

| ID | Requirement | Preconditions / input | Expected result | Evidence / status |
|---|---|---|---|---|
| F-CAL-01 | CAL-01, BR-03 | Calendar name + tone, Event bound to calendar | Calendar/Event association is retained | UI E2E NOT TESTED |
| F-CAL-02 | CAL-02, BR-04 | Toggle Calendar hidden then visible | Display changes only; data remains | Static code review; runtime NOT TESTED |
| F-EVT-01 | EVT-01, BR-06 | All-day event 10/12–12/12 | Visible through inclusive 12/12 | Validation/domain path exists; UI NOT TESTED |
| F-EVT-02 | EVT-01 | Timed event start/end, invalid reversed same-day time | Valid saves; invalid rejects | `validation.test.ts` covers invalid inputs; UI NOT TESTED |
| F-EVT-03 | REM, BR-09 | 0, 40320, 40321 minutes and 6 reminders | 0/40320 accepted; 40321/6th rejected or normalized | `validation.test.ts` PASS for limit; UI NOT TESTED |
| F-EVT-04 | EVT recurrence, BR-07 | Daily unbounded event starts 01/01/2024, view Dec 2026 | 31 instances expected by chosen product semantics | L-01 expected fail; status FAIL/open |
| F-EVT-05 | BR-07 / QA-005 | COUNT=3, EXDATE occurrence 2 | Count semantics must be owner-approved; RFC assumption yields 2 | QA-005 expected fail; NeedsDecision |
| F-EVT-06 | BR-08 | Recurring edit/delete: this, following, all | Correct parent/EXDATE/exception records | UI E2E NOT TESTED |
| F-TSK-01 | TSK-02/03, BR-11/12 | Timed task at exact deadline, one millisecond after | Exact time incomplete; after deadline overdue; done always completed | `tasks.test.ts` PASS |
| F-TSK-02 | BR-11 | Date-only task at 00:00 next VN day | Before boundary incomplete, boundary overdue | `tasks.test.ts` PASS |
| F-TSK-03 | BR-13 | Parent with 0/2/3 subtasks, mixed done | Progress 0/0 or rounded percentage; parent status manual | `subtaskProgress` code; no dedicated UI test, NOT TESTED |
| F-TSK-04 | BR-14 | Add subtask to parent and attempt child-of-child | Child only one level; child-of-child blocked | `taskStore.ts:189` guard; runtime NOT TESTED |
| F-TSK-05 | BR-22 | Toggle important/urgent combinations | q1/q2/q3/q4 map solely from flags | `getTaskQuadrant` static; UI NOT TESTED |
| F-ACT-01 | ACT/BR-15 | Point activity and completed range across midnight | Point has no status/duration; range duration is exact | `activityStore.test.ts` PASS for 45 minutes |
| F-ACT-02 | ACT/BR-15 | Range end before start same date | Validation rejects | `validation.ts` static; test coverage NOT TESTED |
| F-ACT-03 | ACT-04/06 | Multiple In Progress, finish/cancel, reopen | Multiple allowed; only in-progress cancel; resume prompt | code path present; UI E2E NOT TESTED |
| F-CDN-01 | CDN/BR-21 | Date-only task, timed task, all-day/timed event at target | Targets use VN UTC+7 rules; done/started event excluded | `countdown.test.ts` PASS one date-only reminder; full matrix NOT TESTED |
| F-CDN-02 | CDN-02 | Parent overdue + child + completed + future event | Only parent task (including overdue) and future event listed | static `buildCountdown`; runtime NOT TESTED |
| F-TRS-01 | TRS/BR-05 | Delete Event/Task/Activity then list default/includeDeleted | Soft-deleted item hidden by default, appears in trash | Repository static; IDB runtime NOT TESTED |
| F-TRS-02 | TRS/BR-05 | Restore event whose calendar is also deleted | Calendar restored before event | `store.ts` path; IDB/runtime NOT TESTED |
| F-TRS-03 | TRS-004 | Permanent delete or purge expired | Payload removed; tombstone behavior per ADR 007 | Phase 04 static/repro; runtime NOT TESTED |
| F-SET-01 | SET-01/02 | Light/Dark/System and reopen | Theme/defaults persist in local stores/preferences | UI E2E NOT TESTED |
| F-SET-02 | SET-03/BR-24 | Create PIN, wrong/right PIN, lock | Data inaccessible before unlock; right PIN opens; token clears on session end | PIN unit exists; full UI NOT TESTED |
| F-UX-01 | UX-002/005 | Search title/note across Event/Task/Activity | Only matching records remain; exact active view behavior | App code present; UI E2E NOT TESTED |
| F-UX-02 | UX-002/007 | N, Ctrl/Cmd+K, slash, Esc, drawer overlay | Correct focus/create/close action | App/hooks present; keyboard E2E NOT TESTED |
| F-GGL-01 | SYN-004/005/009 | Fake remote edit, local newer/older, 401/410 | Mapping and LWW/retry rules are applied | `googleSync.test.ts` mocked PASS; real NOT TESTED |
| F-GGL-02 | SYN-010/011/013 | Google task date only, unlink account | Local due time preserved; linked rows removed locally only | mocked/unit/static; account real NOT TESTED |
| F-DRV-01 | ADR 007 | Drive snapshot with metadata, tombstone, conflict and UI trigger | Sanitize/merge/rehydrate invariant; manual button reports state | `driveSync.test.ts`, `driveSync.integration.test.ts` PASS; UI/browser/real Drive NOT TESTED |
| F-PWA-01 | ADR 008 | Build, install/reload offline | Service worker controls reload and app opens | Build/static icon regression PASS; E2E BLOCKED before assertion because Chromium executable is missing |

## Functional issue references

- QA-002: Drive UI/hook and coordinator integration are now implemented; real account/browser verification remains NOT TESTED.
- QA-005/L-01: recurrence semantics/implementation remain open and have expected-fail repros.
- QA-006: PWA asset references are broken even though build succeeds.
- QA-010/011/012: backup/sync recovery issues belong to Phase 04 and are not duplicated here.

## Remediation execution (21/12/2026)

- `npm run test:e2e` was attempted. Playwright failed before the first assertion because its Chromium executable was absent in the sandbox cache.
- `npx playwright install chromium` was attempted and failed with `ENOTFOUND cdn.playwright.dev`; therefore event CRUD, view switching, offline reload, backup/restore, drawer and viewport screenshots remain **NOT TESTED/BLOCKED**.

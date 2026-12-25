# Functional Test Report

> **Cập nhật:** 21/12/2026 · **Phase:** 05 · **Chế độ:** AUDIT

## 1. Execution evidence

| Lệnh | Kết quả | Trạng thái |
|---|---|---|
| `npx tsc -b` | exit code 0 | PASS |
| `npx vitest run` | 16 file passed; 81 passed; 6 expected fail; exit code 0 | PASS với open regressions |
| Domain tests (`tasks`, `countdown`, `activityStore`, `validation`) | Task boundary, activity cross-midnight và validation limit pass | PASS cho cases đã có |
| Recurrence regression | L-01 và QA-005 expected fail, đối chứng pass | FAIL/open theo issue; không che bằng skip |
| UI/E2E Chromium | Attempt Phase 01 bị treo sau khi test bắt đầu và được dừng | NOT TESTED |

## 2. Functional status by area

| Area | Status | Evidence | Limitation |
|---|---|---|---|
| Task overdue/completed | PASS | `src/lib/tasks.test.ts`: exact timed boundary, date-only boundary, done precedence | Chưa chạy UI form/Repository thật |
| Task quadrant/subtask | NOT TESTED | Code `getTaskQuadrant`, guard parent one-level, `subtaskProgress` | Chưa có component test/runtime flow |
| Activity duration | PASS | `src/lib/activityStore.test.ts`: 23:30→00:15 = 45 phút | Start/finish/cancel UI chưa chạy |
| Input validation | PASS | `src/domain/validation.test.ts`: invalid date/time, reminder and recurrence limit | Chưa bao phủ toàn bộ negative matrix |
| Countdown/reminder | NOT TESTED | `countdown.test.ts` verifies date-only reminder target | Full event/task matrix and UI ticker chưa chạy |
| Recurrence normal range | PASS for current unit expectations | `rrule.test.ts` round-trip/EXDATE/RDATE | QA-005/L-01 remain open |
| Recurrence unbounded after 730 | FAIL — L-01 | `rrule.regression.test.ts` expected fail | Behavior disappears from later view |
| COUNT + EXDATE | FAIL under RFC assumption — QA-005 | regression expected fail | Owner decision required |
| Calendar/Event CRUD and scope UI | NOT TESTED | Store code and validation exist | E2E hung; no component test framework |
| Trash/restore/90-day behavior | NOT TESTED | Repository/store code reviewed in Phase 04 | No browser IDB fixture |
| PIN/settings/search/keyboard | NOT TESTED | Static code exists | No completed UI E2E |
| Google Calendar/Tasks | NOT TESTED real; mocked unit exists | `googleSync.test.ts` | No account/consent/API real |
| Drive multi-device | FAIL as complete feature — QA-002 | foundation tests but no `syncDrive` caller | UI/auto-sync open |
| PWA/offline | NOT TESTED in this run; QA-006 open | build generates SW; E2E hung; missing icons | Need browser rerun/assets fix |

## 3. Notable findings and links

- **QA-005 / L-01:** recurrence result depends on interpretation of 730 and COUNT+EXDATE. The expected-fail tests include a positive control, so the failure is reproducible rather than a missing fixture.
- **QA-002:** Google Drive sync is not a user-available functional flow, despite core merge/adapter tests.
- **QA-006:** PWA manifest/HTML asset mismatch was found in Phase 03; functional PWA acceptance remains blocked by that finding and absent E2E result.
- **QA-010/011/012:** data corruption/partial sync and retry issues are tracked by Phase 04; not repeated as duplicate IDs.

## 4. Functional release view

Core pure rules for Task status, Activity duration and input validation have **PASS** evidence. The core UI workflows, recurrence edge semantics, Trash/IndexedDB runtime, real Google, Drive user flow and offline reload have **NOT TESTED** or open failures. Therefore functional acceptance for this phase is **NOT TESTED**, not a product release pass.

## 5. Definition of Done

- All major functional areas classified: **PASS** — cases/report tables.
- Core cases executed with real command evidence: **PASS** — execution table.
- Every open defect has repro or existing issue link: **PASS** — QA-005/L-01 and Phase 04 IDs.
- Functions not runnable are explicitly marked: **PASS** — UI/real-account/browser rows.
- No Critical defect hidden: **PASS** — none found; High/Medium issues remain in tracker.

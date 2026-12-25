# Functional Test Plan

> **Cập nhật:** 21/12/2026 · **Phase:** 05 · **Chế độ:** AUDIT

## Mục tiêu

Đối chiếu các luồng người dùng chính với FR/SRS/BR, bao phủ happy path, negative path, boundary, state transition, interaction và recovery. Unit/domain tests được chạy thật; UI/E2E chỉ đánh dấu `PASS` khi có assertion thực tế. Không dùng fake Google/Repository để tuyên bố đã kiểm thử tài khoản hoặc trình duyệt thật.

## Phạm vi và thứ tự

1. Domain boundaries: validation, Task status, Countdown, Activity duration, recurrence.
2. Local workflows: Calendar/Event/Task/Activity/Trash/Settings qua Repository.
3. Cross-feature: search, countdown navigation, recurrence scopes, PIN/offline.
4. Google adapter với fake API; Google/Drive thật là `NOT TESTED`.
5. UI/E2E Chromium; test hiện treo nên giữ `NOT TESTED` và không chạy sang claim pass.

## Entry/exit criteria

- Entry: build/typecheck xanh, tài liệu SRS/FR/known leads đã đọc.
- Exit: test cases có expected result và evidence; lỗi có `QA-NNN` + repro; thiếu môi trường ghi `NOT TESTED`/`BLOCKED`.
- Không sửa business logic trong phase này.

## Kế hoạch theo khu vực

| Khu vực | Requirement | Cases ưu tiên | Công cụ | Exit evidence |
|---|---|---|---|---|
| Calendar/Event | CAL/EVT, BR-03–09 | create/edit/delete, all-day inclusive, timed, multi-day, reminders, recurrence scopes | Vitest domain + Playwright nếu chạy được | Case result + repro |
| Recurrence | FR-EVT-010…016, BR-07/08 | RRULE/RDATE/EXDATE, COUNT, 730, unbounded, this/following/all | `rrule.test.ts`, regression test | L-01/QA-005 state rõ |
| Task | TSK, BR-11–14/22 | exact deadline, derived status, child one level, matrix, cascade | `tasks.test.ts`, validation tests, UI | Boundary evidence |
| Activity | ACT, BR-15 | point/range, cross-midnight, in-progress, cancel/finish/resume | activity unit + UI | Duration/state evidence |
| Countdown/Reminder | CDN, REM, BR-09/10/21 | due target, overdue, done/child exclusion, reminder sort/cap | `countdown.test.ts` | PASS/NOT TESTED |
| Trash | TRS, BR-05 | soft delete, restore relation, permanent delete, 90-day purge | Repository/browser | Tombstone and relation evidence |
| Settings/PIN | SET, BR-01/02/24 | theme, locale, create/unlock/lock, bad PIN, lockout | unit + Playwright | State transition evidence |
| Search/UI | UX-002…007 | search Event/Task/Activity, shortcuts, drawers, dialog errors | Playwright | NOT TESTED if browser hangs |
| Google | SYN, BR-16…20 | mapping, LWW, retry, unlink | fake fetch/unit | Mocked only; real NOT TESTED |
| PWA/offline | ADR 008, NFR-HOST | build, SW, reload offline, asset/manifest | build + Playwright | Build pass; E2E currently NOT TESTED |

## Test data policy

Use deterministic 2026 date keys, repository fakes or browser test profile only. Do not use real user data, real Google tokens or real Drive accounts. A failed expected-fail regression is evidence of an open issue, not a reason to weaken the assertion.

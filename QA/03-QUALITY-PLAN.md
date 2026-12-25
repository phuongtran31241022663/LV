# Quality Plan

> **Cập nhật:** 21/12/2026 · **Phase:** 01 · **Chế độ:** AUDIT

Kế hoạch dưới đây khớp đúng 13 phase trong `QA/phases.json`. Audit không sửa business logic; chỉ báo cáo, test tái hiện, cấu hình test và tài liệu được phép. Phase 12 chỉ được sửa những finding được chủ dự án duyệt qua `qa:approve`.

## 1. Thứ tự và phụ thuộc

`01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11 → cổng duyệt → 12 → 13`.

Phase 02–10 độc lập tương đối nhưng dùng baseline và Issue Tracker chung. Phase 04 phải hoàn thành trước khi phase 11 kết luận data integrity; phase 09 phải xác nhận test tái hiện trước final gate. Phase 10 là review độc lập các báo cáo 02–09. Phase 11 tổng hợp; phase 12 bị chặn ở cổng chủ dự án; phase 13 không được `RELEASE` nếu còn phase blocked/stuck hoặc Critical/High mở.

## 2. Nhiệm vụ theo phase

| Phase | Mục tiêu và phạm vi | File/module liên quan | Tiêu chí kiểm tra và công cụ | Đầu ra bắt buộc | Điều kiện hoàn thành / phụ thuộc |
|---|---|---|---|---|---|
| 01 | Discovery, risk, quality plan | `package.json`, `src/`, `docs/`, `QA/00-KNOWN-LEADS.md` | Đọc tài liệu; `npm run build`, `npm test`, `npm run test:tz`, `npm run design:lint`, `npm run test:qa`; ghi đúng PASS/NOT TESTED | `QA/01-PROJECT-BASELINE.md`, `QA/02-RISK-REGISTER.md`, `QA/03-QUALITY-PLAN.md`, tracker | Hoàn thành bảng baseline/risk/13 phase; không có business diff |
| 02 | Audit yêu cầu, kiến trúc và traceability; tách quyết định đã chốt khỏi đề xuất | `docs/01-project`, `docs/02-requirements`, `docs/04-architecture`, `ADR/`, `src/main.tsx`, `src/data/` | Đối chiếu PRD/SRS/FR/ADR với code; tìm yêu cầu orphan/conflict; không tự chốt TODO | `QA/02-REQUIREMENTS-AUDIT.md`, `QA/02-ARCHITECTURE-AUDIT.md`, `QA/02-TRACEABILITY-MATRIX.md`, `QA/02-OPEN-DECISIONS.md` | Có file:dòng cho gap; phụ thuộc Phase 01 |
| 03 | Review code quality, strict typing, layering, naming, debt | `src/domain`, `src/data`, `src/lib`, `src/components`, `tsconfig.json`, package scripts | `npx tsc -b`, review import boundary, tìm `any`, dead code, direct storage; chỉ thêm báo cáo/test | `QA/03-CODE-QUALITY-REPORT.md`, `QA/03-TECHNICAL-DEBT.md` | Không sửa source business; phụ thuộc baseline/architecture |
| 04 | Kiểm tra toàn vẹn dữ liệu P0 và khả năng phục hồi | `IndexedDbRepository`, `Repository`, `backup.ts`, `driveSync.ts`, `merge.ts`, tests | `npx tsc -b`, `npx vitest run`; thêm test regression cho L-01/L-03/L-04 nếu tái hiện; transaction/migration/tombstone/backup | `QA/04-DATA-INTEGRITY-REPORT.md`, `QA/04-BACKUP-RESTORE-REPORT.md`, `QA/04-INDEXEDDB-REPORT.md`, `QA/04-DATA-TESTS.md` | Mỗi bug có test `it.fails` hoặc lý do test thủ công; phụ thuộc Phase 02/03 |
| 05 | Functional QA theo acceptance flows | `src/components`, `src/lib/tasks.ts`, `rrule.ts`, `countdown.ts`, `activityStore.ts`, E2E | Chạy unit; viết test domain/regression; kiểm create/edit/delete, recurring scopes, overdue, activity, countdown, search, trash; không giả vờ pass UI chưa chạy | `QA/05-FUNCTIONAL-TEST-PLAN.md`, `QA/05-FUNCTIONAL-TEST-CASES.md`, `QA/05-FUNCTIONAL-TEST-REPORT.md` | Cases có FR/BR và kết quả; phụ thuộc findings data/requirements |
| 06 | Security/privacy threat review | `LoginGate.tsx`, `pinLockout.ts`, `session.ts`, `googleAuth.ts`, `backup.ts`, `driveSync.ts`, `SECURITY.md` | Review secret/token/storage boundary, input/backup redaction, OAuth scope, lockout; test không tấn công account thật | `QA/06-SECURITY-ASSESSMENT.md`, `QA/06-VULNERABILITY-REGISTER.md` | Findings có severity/evidence; phụ thuộc Phase 02 và data boundary |
| 07 | Reliability/recovery/browser compatibility | `driveAdapter.ts`, `driveSync.ts`, `googleAuth.ts`, `pwa.ts`, `playwright.config.ts`, `tests/e2e` | Retry/network/offline, duplicate Drive file, reload, migration recovery; chạy browser matrix nếu môi trường có; ghi NOT TESTED nếu thiếu | `QA/07-RELIABILITY-REPORT.md`, `QA/07-COMPATIBILITY-MATRIX.md`, `QA/07-RECOVERY-TESTS.md` | Không hạ tiêu chuẩn do thiếu browser; phụ thuộc 04/06 |
| 08 | Performance, accessibility, responsive audit | `src/components`, `src/index.css`, `src/styles`, `DESIGN.md`, `playwright.config.ts` | Keyboard/focus/labels/contrast; viewport 320/640/1024/1440; bundle/perf/trace nếu có công cụ; không đo thì ghi NOT TESTED | `QA/08-PERFORMANCE-REPORT.md`, `QA/08-ACCESSIBILITY-REPORT.md`, `QA/08-RESPONSIVE-REPORT.md` | Evidence từ axe/manual/Playwright hoặc giới hạn cụ thể; phụ thuộc 05/07 |
| 09 | Đánh giá chiến lược và độ đủ của automation | `*.test.ts(x)`, `tests/`, `vitest.config.ts`, `playwright.config.ts`, package scripts | `npx tsc -b`, `npx vitest run` (đúng hai command trong config); tìm skip/todo, xác định coverage gaps, thêm regression tests được phép | `QA/09-TEST-STRATEGY.md`, `QA/09-TEST-COVERAGE.md`, `QA/09-AUTOMATION-REPORT.md` | Không dùng test pass để che thiếu coverage; phụ thuộc findings 04/05/07/08 |
| 10 | Adversarial review độc lập | Tất cả báo cáo 02–09 và code liên quan | Đọc lại finding, chạy lại repro quan trọng, tìm false positive/missed issue; tách confirmation khỏi phỏng đoán | `QA/10-INDEPENDENT-REVIEW.md`, `QA/10-MISSED-ISSUES.md`, `QA/10-FINAL-VERIFICATION.md` | Phải có xác minh độc lập; phụ thuộc các phase audit trước |
| 11 | Coordination và final quality report | Toàn bộ `QA/`, đặc biệt tracker và reports | Gộp ID trùng, kiểm consistency severity/status/evidence, xác định release blockers; không tự đánh dấu fixed/verified | `QA/05-FINAL-QUALITY-REPORT.md`, cập nhật `QA/04-ISSUE-TRACKER.md` | Có finding duy nhất, đề xuất sửa và danh sách cần chủ duyệt; phụ thuộc 10 |
| 12 | Remediation có kiểm soát | Chỉ source/test/docs liên quan đến ID đã approve | `npm run qa:approve` trước; sửa từng finding được duyệt; `npx tsc -b`, `npx vitest run`; log diff/test/reason | `QA/12-REMEDIATION-LOG.md` | Không tự duyệt, không sửa finding ngoài danh sách; phụ thuộc cổng chủ dự án |
| 13 | Final verification và quyết định release | Code, tracker, tất cả reports, build/test | `npx tsc -b`, `npx vitest run`, `npm run build`; kiểm điều kiện Critical/High, functional, data, security, regression, docs, independent review | `QA/13-RELEASE-DECISION.md` | Chỉ `DECISION: RELEASE` khi mọi điều kiện PASS, không blocked/stuck và không Critical/High mở; phụ thuộc 12 |

## 3. Phân công theo rủi ro

- Data integrity và sync (R-01–R-06): Phase 04 trước, rồi 05/07/09.
- Security/privacy (R-08–R-09): Phase 06, đối chiếu lại ở 10 và 13.
- Browser/PWA/accessibility/performance (R-10–R-12): Phase 07–09; thiếu môi trường phải giữ `NOT TESTED` hoặc `BLOCKED`.
- Documentation/release readiness (R-14–R-15): Phase 02, 11, 13.

## 4. Definition of Done của kế hoạch

Mỗi phase phải có deliverable đúng `QA/phases.json`, evidence file:dòng hoặc lệnh thực tế, trạng thái chỉ dùng `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, và dependency rõ ràng. Không phase nào được thêm, bỏ hoặc đổi thứ tự. `qa:complete` là cổng hình thức; chất lượng nội dung và release verdict phải dựa trên bằng chứng trong các báo cáo.

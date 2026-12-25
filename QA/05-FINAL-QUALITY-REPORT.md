# Final Quality Report

> **Cập nhật:** 21/12/2026 · **Phase:** 12 · **Chế độ:** REMEDIATION UPDATE · **QA Lead coordination**

## 1. Phạm vi và kết luận điều phối

Phase 01–10 đã được tổng hợp vào một Issue Tracker duy nhất. Phase 12 đã sửa đúng bốn finding được duyệt: QA-002, QA-006, QA-010 và QA-011. Chưa có finding nào được đánh dấu Verified hoặc Accepted-Risk; việc xác minh độc lập vẫn thuộc Phase 13.

Kết luận sau Phase 13: **chưa đủ điều kiện phát hành**. QA-002/006/010/011 đã được xác minh độc lập (`Verified`), nhưng QA-016, QA-012, QA-015 và các NeedsDecision còn mở; nhiều bề mặt runtime chưa kiểm chứng. Playwright bị BLOCKED vì thiếu Chromium và DNS CDN.

## 2. Những gì đã xác minh

| Area | Evidence thật | Result |
|---|---|---|
| TypeScript/build | `npm run typecheck`, `npm run build` | PASS; build transform 2,277 modules, sinh service worker |
| Unit/data suite | `npx vitest run` | PASS command; 17 files, 88 passed, 4 expected fail, 92 total |
| Timezone consistency | `npm run test:tz` | PASS command; 17 files, 88 passed, 4 expected fail ở `Asia/Ho_Chi_Minh` và `UTC` |
| QA harness | `npm run test:qa` | PASS; 25/25 tests |
| Design lint | `npm run design:lint` | PASS command; 0 errors, 31 warnings, 1 info |
| Remediated regressions | Phase 13 targeted challenge + full Vitest | QA-002/006/010/011 PASS và tracker Verified; real browser/account vẫn chưa test |
| Requirements/architecture | Phase 02 reports, source/ADR/TODO cross-check | QA-001/002/003/004/005 có evidence và trạng thái phù hợp |
| Security | static review + unit tests | Có controls tích cực; không đủ bằng chứng cho real OAuth, dependency hoặc production headers |
| Reliability/accessibility/responsive/performance | static review, build baseline, reports | Có baseline/risk; runtime browser/device chưa được chứng minh |
| Test automation | verbose Vitest, discovery/skip audit, coverage attempt | Unit/data harness chạy; coverage/component/IndexedDB thật còn thiếu |

## 3. Những gì chưa kiểm tra được

| Mục | Status | Lý do |
|---|---|---|
| E2E offline/reload và UI acceptance | BLOCKED / NOT TESTED | Chromium executable thiếu; install bị `ENOTFOUND cdn.playwright.dev`, không chạy được assertion |
| Chrome/Edge/Firefox/Safari và Android/Windows | NOT TESTED | Không có session/device matrix hoàn chỉnh; browser inventory bị giới hạn |
| IndexedDB migration/quota/blocked/two-tab | NOT TESTED | Không có fake/browser harness hoàn chỉnh |
| Google OAuth/Calendar/Tasks và Drive thật | NOT TESTED | Không có test account/consent/production origin |
| Dependency audit | NOT TESTED | `npm audit --omit=dev --json` bị `ENOTFOUND registry.npmjs.org` |
| Coverage line/branch/function | BLOCKED | `@vitest/coverage-v8` thiếu; cài package bị DNS registry chặn |
| Component test/DOM accessibility/runtime | NOT TESTED | Không có Testing Library/jsdom hoặc `*.test.tsx` |
| TTI/LCP/fps/memory, large-data benchmark | NOT TESTED | Không có browser trace/profiler/dataset threshold |
| Production GitHub Pages/HTTPS/CSP/redirect | NOT TESTED | Chưa có deployment evidence trong môi trường audit |

## 4. Thống kê Issue Tracker

| Severity | Open | NeedsDecision | Fixed | Verified | Accepted-Risk | Tổng |
|---|---:|---:|---:|---:|---:|---:|
| Critical | 0 | 0 | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 2 | 0 | 2 |
| Medium | 7 | 2 | 0 | 2 | 0 | 11 |
| Low | 2 | 2 | 0 | 1 | 0 | 5 |
| **Tổng** | **9** | **4** | **0** | **5** | **0** | **18** |

Release blockers đã được Phase 13 xác minh: **QA-002, QA-006, QA-010, QA-011**. Không còn High ở trạng thái Open, nhưng QA-016/QA-012/QA-015 và các khoảng trống runtime vẫn chưa được đóng. Các quyết định chờ chủ dự án: **QA-003, QA-005, QA-013, QA-014**.

## 5. Rủi ro lớn nhất

1. **QA-002/006/010/011:** đã `Verified` bằng code/test độc lập; real Drive, browser runtime và quota/blocked IDB vẫn chưa thử.
2. **QA-016:** source contract đã thêm nhưng runtime focus trap/restore chưa kiểm chứng; tracker vẫn Open.
3. **QA-005/L-01, QA-012, QA-015:** recurrence semantics, stale retry và upload retry còn expected fail/open.
4. **QA-017/018:** coverage số học và component/IndexedDB harness vẫn là khoảng trống; QA-019 đã được xác minh khi test PWA bỏ phụ thuộc `dist`.

## 6. Danh sách đề xuất sửa để chủ dự án duyệt

Chỉ các mục `Open` được đưa vào đề xuất. `NeedsDecision` không được tự sửa trước khi có quyết định.

| Ưu tiên | ID | Lý do | Regression/verification | Phạm vi ước lượng |
|---:|---|---|---|---|
| P0 | QA-010 | Đã sửa; Phase 13 cần xác minh độc lập backup conflict/tombstone | `src/data/data-integrity.regression.test.ts` QA-010 pass thật | `src/data/backup.ts`, regression test |
| P0 | QA-002 | Đã nối UI/lifecycle; Phase 13 cần xác minh với browser/account thật | `src/data/driveSync.integration.test.ts` pass; E2E/real Drive NOT TESTED | hook/UI/ADR/integration test đã đổi |
| P0 | QA-006 | Đã sửa source icon và regression độc lập dist; Phase 13 cần install/runtime check | `src/lib/pwa-assets.regression.test.ts` pass thật; E2E BLOCKED | public assets/config/index/test đã đổi |
| P0 | QA-011 | Đã thêm atomic repository batch; Phase 13 cần IndexedDB fault/quota check | `src/data/data-integrity.regression.test.ts` QA-011 pass thật | Repository/IndexedDB/driveSync/regression test đã đổi |
| P1 | QA-015 | Retry/backoff upload tạm thời để không mất lần sync | `src/data/driveAdapter.test.ts:122-130` | `src/data/driveAdapter.ts`, retry tests |
| P1 | QA-005 | Chỉ làm sau khi owner chốt semantics COUNT/EXDATE/730 | `src/lib/rrule.regression.test.ts:29-36` | SRS/ADR hoặc TODO decision, `src/lib/rrule.ts`, tests |
| P1 | QA-016 | Drawer mobile cần focus entry/trap/restore và semantics phù hợp | manual/browser repro mô tả trong `QA/08-ACCESSIBILITY-REPORT.md` | `src/components/Sidebar.tsx`, accessibility/browser tests |
| P2 | QA-017/018/019 | Làm cho release evidence đo được và regression signal độc lập | coverage command, component/IDB tests, fresh-checkout test | `package.json`/lock, `vitest.config.ts`, `*.test.tsx`, IDB harness, PWA test |
| P2 | QA-001/004/008/009 | Giảm documentation/configuration/maintainability debt | static audits trong Phase 02–03 | ADR/architecture/test docs/tsconfig và tách component theo owner decision |

QA-016 source remediation và Playwright/viewport attempt được ghi ở `QA/12-REMEDIATION-LOG.md` và `QA/08-RESPONSIVE-REPORT.md`; chưa đưa thành Fixed vì không có runtime evidence.

## 9. Phase 13 final verification

- QA-010: targeted regression + newer-backup challenge + tombstone challenge **PASS**.
- QA-011: injected middle-store failure + successful multi-store batch challenge **PASS**.
- QA-006/QA-019: source asset regression và test độc lập `dist` cùng `npm run build` manifest generation **PASS**.
- QA-002: Drive coordinator integration pull/apply/upload và offline guard code review **PASS**; real Google/Drive **NOT TESTED**.
- Remaining expected-fail regressions: L-01, QA-005, QA-012, QA-015.
- `it.skip`/`it.todo`/`describe.skip`/`xit` không có; `it.fails` còn lại đều gắn lỗi mở/NeedsDecision đã liệt kê.

Final release conclusion: các lỗi đã duyệt được xác minh, nhưng chưa đủ bằng chứng functional/browser/device và vẫn còn lỗi mở. Xem `QA/13-RELEASE-DECISION.md`.

## 7. Quyết định cần chủ dự án đưa ra

- OD-01–OD-04: phạm vi/kỳ hạn Drive sync, quyền appDataFolder và hành vi khi app đóng.
- OD-05: cấp mã FR mới cho network indicator.
- OD-06/QA-005: semantics RRULE không giới hạn, COUNT+EXDATE và giới hạn 730.
- OD-07/QA-001: cấu trúc `src/app`/`src/features` là target bắt buộc hay tài liệu cũ.
- OD-08/QA-004: archive hay rewrite test cases PHP/MySQL/InfinityFree.
- QA-013: threat model PIN UI lock vs encryption at rest.
- QA-014: kênh báo cáo lỗ hổng riêng tư chính thức.

Các giả định tạm thời đã được ghi trong `QA/02-OPEN-DECISIONS.md`; không xem là chấp thuận rủi ro.

## 8. Hướng dẫn một dòng cho chủ dự án

`npm run qa:approve -- --all-critical-high` (hoặc `--ids QA-001 QA-007`, hoặc `--none`) rồi `npm run qa:auto`

QA Lead không tự chạy lệnh approve. Cổng Phase 12 sẽ dừng cho tới khi chủ dự án chọn phạm vi remediation.

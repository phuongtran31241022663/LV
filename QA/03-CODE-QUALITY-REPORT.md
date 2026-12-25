# Code Quality Report

> **Cập nhật:** 21/12/2026 · **Phase:** 03 · **Chế độ:** AUDIT

## 1. Kiểm tra đã chạy

| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck` | PASS, `tsc -b` exit code 0 |
| `npm run build` | PASS, Vite transform 2277 modules, Workbox tạo 19 precache entries và `dist/sw.js` |
| `npm run design:lint` | PASS, 0 errors, 31 warnings orphaned tokens, 1 info |
| Static search `rg` cho `any`, skip/todo, unsafe assertions, cleanup | Không có `any` trong `src` và không có test skip/todo; có các `as unknown as` được liệt kê ở mục 4 |
| File size/module scan | `src/App.tsx` 34,700 bytes; `CalendarGrid.tsx` 31,497; `TasksWorkspace.tsx` 30,579; `googleSync.ts` 28,089 |

## 2. Đánh giá theo tiêu chí

### Type safety

`tsconfig.json:14` bật `strict: true`, build/typecheck đạt và không có `any` trong source. Tuy nhiên `noUnusedLocals` và `noUnusedParameters` đang tắt ở `tsconfig.json:15-16`, nên dead code/parameter không được compiler cảnh báo. Đây là debt QA-008, không phải lỗi runtime đã tái hiện.

### Layering và state

`src/domain/` không import React trong static import graph; UI lấy repository qua `RepositoryProvider`. Các hook/store ở `src/lib/` dùng `useRepository`, còn adapter IndexedDB nằm ở `src/data/`. Đây là boundary hợp lý theo ADR 001. `src/App.tsx` làm composition root nhưng đang chứa nhiều view state, keyboard shortcut, backup/import, countdown và điều phối dialog; vấn đề này được ghi là debt QA-009 vì làm tăng rủi ro thay đổi, chưa có bằng chứng một bug cụ thể.

### Async, cleanup và resource lifecycle

Các timer/listener chính có cleanup nhìn thấy được: `src/App.tsx:132-157,289-290`, `src/lib/useGoogleIntegration.ts:161-172`, `src/components/TopHeader.tsx:82-105`, `src/components/ui/Modal.tsx:111-114`. Không thấy leak chắc chắn qua static review. Fault injection và browser profiler thuộc Phase 07/08, hiện `NOT TESTED`.

### Error handling

Store/hook có `try/catch` và đưa lỗi về toast/state. `googleFetch` có retry policy và `googleSync` xử lý 401/410 trong test giả. `storage.ts:1-15` nuốt lỗi localStorage; đây phù hợp mục tiêu không làm sập app nhưng không có telemetry/feedback, nên ghi vào technical debt chứ chưa phải finding.

## 3. Findings đã xác minh

| ID | Severity | Status | File:dòng và đoạn liên quan | Điều kiện | Hậu quả | Cách xác minh / đề xuất |
|---|---|---|---|---|---|---|
| QA-006 | Medium | Open | `vite.config.ts:15,27-29`; `index.html:9-11`; `public/` chỉ có `favicon.svg`; `dist/manifest.webmanifest` tham chiếu `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Build production hoặc cài PWA đọc các URL icon được khai báo | Icon PWA/favicon PNG trả 404; manifest không có đủ icon cài đặt dù build PASS | Regression `src/lib/pwa-assets.regression.test.ts` chạy `it.fails`; thêm đúng asset hoặc sửa cấu hình rồi gỡ `.fails` |
| QA-008 | Low | Open | `tsconfig.json:15-16`: `noUnusedLocals` và `noUnusedParameters` = false | Có import/biến/parameter không dùng | Compiler không bắt được một nhóm dead code; tăng chi phí review | Đánh giá bật hai cờ trong Phase 12/maintenance; chạy typecheck và xử lý lỗi phát sinh |
| QA-009 | Medium | Open | `src/App.tsx` 34,700 bytes với nhiều trách nhiệm; `src/components/calendar/CalendarGrid.tsx` 31,497 bytes; không có `src/features` như kiến trúc target | Thay đổi một feature chạm composition root lớn và nhiều dependency | Tăng regression risk, khó cô lập test và review; không phải lỗi behavior đã tái hiện | Tách theo feature/hook sau khi owner chốt QA-001; thêm component tests trước khi refactor |

## 4. Review các điểm dễ nhầm là lỗi

- `as unknown as` xuất hiện ở `backup.ts:69`, `merge.ts:135-177`, `driveSync.ts:126-130` và fake repository tests. Đây là điểm cần giảm dần vì che mất kiểm tra kiểu, nhưng không tự gọi là bug khi validator/typed Repository đang cung cấp contract.
- `localStorage` trong `App.tsx` dùng cho view preference, không phải kho dữ liệu nghiệp vụ; không vi phạm ADR 001 nếu dữ liệu domain vẫn đi qua Repository.
- Cleanup của timer/event listener có mặt ở các hook quan trọng; không thêm finding leak khi chưa có profiler/repro.
- L-03/L-04/L-05/L-06 là các nghi vấn data/sync, được chuyển cho Phase 04/07; Phase 03 không tạo ID trùng.

## 5. Đề xuất ưu tiên

1. Sửa QA-006 vì có thể kiểm chứng bằng file/build và ảnh hưởng khả năng cài PWA.
2. Đưa QA-008 vào technical baseline; chỉ bật compiler flags sau khi có thời gian xử lý lỗi hiện hữu.
3. Chỉ refactor QA-009 sau khi owner xử lý QA-001 và có test UI/regression đủ bảo vệ hành vi.

## 6. Definition of Done

- Module chính đã được review: **PASS** — data/domain/lib/components/App/vite/package.
- Typecheck/build/lint đã chạy thật: **PASS** — mục 1.
- Finding có file:dòng, điều kiện, hậu quả và xác minh: **PASS** — QA-006/008/009 và tracker.
- Nhận xét chủ quan được tách khỏi finding: **PASS** — mục 4.
- Browser profiler và runtime fault injection: **NOT TESTED** — chuyển Phase 07/08.

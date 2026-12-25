# Project Baseline

> **Cập nhật:** 21/12/2026 · **Phase:** 01 · **Chế độ:** AUDIT
> **Phạm vi:** discovery thực tế cho vòng SQA/QC 13 phase

## 1. Kết luận ngắn

LichViet hiện là ứng dụng React/Vite/TypeScript local-first, với dữ liệu nghiệp vụ đi qua `Repository` và IndexedDB. Build và unit suite hiện xanh; suite có một regression test `it.fails` cho nghi vấn RRULE L-01, vì vậy kết quả `79 passed | 1 expected fail` không phải là bằng chứng rằng mọi quy tắc lặp đã đúng. Core Google/Drive có mã và test giả lập, nhưng các luồng với tài khoản thật, Drive thật, trình duyệt khác Chromium và thiết bị Android/Windows chưa được xác minh.

Phase 01 ghi nhận hiện trạng và rủi ro, không kết luận phát hiện từ `QA/00-KNOWN-LEADS.md` là lỗi đã xác minh. Các vai trò chuyên biệt phải tái hiện độc lập trước khi thêm `QA-NNN` vào Issue Tracker.

## 2. Stack và kiến trúc thực tế

| Mục | Bằng chứng | Trạng thái kiểm tra |
|---|---|---|
| React 19 + Vite + TypeScript strict | `package.json`; `src/main.tsx:1-20`; `tsconfig.json` | PASS qua `npm run build` |
| UI dùng các store/hook qua Repository | `src/data/Repository.ts:1-24`; `src/data/RepositoryProvider.tsx:1-60`; `src/App.tsx:18-19,74` | Đã xác minh bằng đọc code; behavior UI còn thuộc phase 05 |
| Kho chính IndexedDB | `src/data/IndexedDbRepository.ts:5,43,77-90`; `DATABASE_VERSION = 2` | Đã xác minh bằng đọc code; migration/runtime cần phase 04 |
| PWA static/offline | `vite.config.ts`; `src/lib/pwa.ts`; `tests/e2e/offline.spec.ts` | E2E attempt `NOT TESTED` trong phiên này do test treo |
| Google Identity Services token model | `src/lib/googleAuth.ts:2-5,58-80,109-155`; `src/lib/googleSync.ts` | Mocked tests có; tài khoản thật `NOT TESTED` |
| Drive appDataFolder | `src/data/driveAdapter.ts:25-158`; `src/data/driveSync.ts:270-340` | Unit/mocked tests có; Drive thật và UI gọi sync `NOT TESTED` |
| Không dùng backend làm runtime v1 | `SPEC.md:16-21`; `README.md:11-18`; mã ứng dụng hiện tại không có luồng PHP | Kiến trúc phù hợp; di sản tài liệu/schema PHP còn cần phase 02 rà soát |

## 3. Tính năng và mức hoàn thiện

| Khu vực | Bằng chứng thực tế | Mức hiện tại | Giới hạn cần kiểm tra |
|---|---|---|---|
| Vỏ app, điều hướng, theme, responsive CSS | `src/App.tsx`, `src/components/`, `src/index.css`, `src/styles/` | Đã triển khai trong mã | Chưa audit đầy đủ 320/640/1024/1440 px, screen reader và keyboard |
| Calendar/Event và recurrence | `src/components/calendar/`, `src/lib/rrule.ts`, `src/lib/rrule.test.ts` | Đã triển khai trong mã | L-01/L-02 cần xác minh; phạm vi sửa/xóa cần E2E |
| Task, Activity, Countdown | `src/components/tasks/`, `src/components/activity/`, `src/components/countdown/`, `src/lib/tasks.ts`, `src/lib/activityStore.ts`, `src/lib/countdown.ts` | Đã triển khai trong mã | Luồng UI và biên quá hạn cần phase 05 |
| PIN cục bộ | `src/components/LoginGate.tsx`, `src/lib/pinLockout.ts`, `src/lib/session.ts` | Đã triển khai trong mã | Mô hình đe dọa và giới hạn không mã hóa dữ liệu cần phase 06 |
| Thùng rác, migration, tombstone | `src/data/IndexedDbRepository.ts:77-224`, `src/domain/entities.ts`, `src/data/Repository.ts` | Đã triển khai trong mã | Transaction/migration thực tế và phục hồi cần phase 04 |
| JSON backup/restore | `src/data/backup.ts:34-126`, `src/data/backup.test.ts`, `src/App.tsx:231-252` | Đã triển khai trong mã | Merge theo `updatedAt`/tombstone là nghi vấn L-03, cần tái hiện |
| Google Calendar/Tasks | `src/lib/googleSync.ts`, `src/lib/googleSync.test.ts`, `src/lib/useGoogleIntegration.ts` | Có adapter và UI liên kết | Chỉ fake API; OAuth/API/410/412/tài khoản thật chưa kiểm tra |
| Drive multi-device sync | `src/domain/merge.ts`, `src/data/driveSync.ts`, `src/data/driveAdapter.ts` và test cạnh file | Core foundation | TODO còn giao diện/nút sync/tự động; duplicate file/transaction cần phase 04/07 |
| PWA offline | `src/lib/pwa.ts`, `vite.config.ts`, `tests/e2e/offline.spec.ts` | Có cấu hình và test mục tiêu | Test Chromium trong phiên này bị treo; cài thật Android/Windows chưa kiểm tra |

## 4. Kết quả lệnh đã chạy trong phase

| Lệnh | Kết quả quan sát được | Trạng thái |
|---|---|---|
| `npm run build` | `tsc -b` thành công; Vite tạo bundle và Workbox `dist/sw.js` | PASS |
| `npm test` | `14 passed`; `79 passed \| 1 expected fail (80)`; exit code 0 | PASS với regression expected fail được ghi nhận |
| `npm run test:tz` | `14 passed`; `79 passed \| 1 expected fail (80)` ở cả `Asia/Ho_Chi_Minh` và `UTC` | PASS với cùng giới hạn |
| `npm run design:lint` | `errors: 0`, `warnings: 31`, `infos: 1` | PASS; cần theo dõi cảnh báo token |
| `npm run test:qa` | `tests 25`, `pass 25`, `fail 0` | PASS |
| `npm run test:e2e` | Chromium khởi động và test bắt đầu nhưng không kết thúc; tiến trình được dừng sau khi treo | NOT TESTED |

`npm run test:e2e` không được ghi là FAIL của sản phẩm vì trong phiên này chưa có kết quả assertion cuối; nguyên nhân và khả năng tái chạy sẽ được phase 07/09 điều tra. Không có tài khoản Google/Drive thật hoặc thiết bị Android/Windows trong môi trường này, nên các kiểm tra đó là `NOT TESTED`.

## 5. Tài liệu lệch hoặc còn giới hạn

- `MEMORY.md` có lịch sử kết quả cũ và tự ghi chú rằng một số dòng số liệu đã sai; baseline này ưu tiên lệnh vừa chạy hơn lịch sử.
- `docs/07-testing/Test-Report.md:3-7,23` vẫn mang ngày cũ và ghi các audit/Google/thiết bị chưa thực hiện. Đây là giới hạn tài liệu, không phải bằng chứng cho kết quả phase hiện tại.
- `docs/07-testing/Test-Plan.md` vẫn chứa mục PHP/MySQL/InfinityFree di sản nhưng đầu tài liệu đã ghi không áp dụng cho v1; phase 02 phải đánh giá truy vết kiến trúc.
- `docs/01-project/TODO.md:11-16,58-90` còn các quyết định mở về chu kỳ sync, quyền Drive, nhắc khi app đóng và kiểm thử thật.

## 6. Những gì chưa xác minh

| Hạng mục | Trạng thái | Phase phụ trách |
|---|---|---|
| Chạy qua toàn bộ giao diện và acceptance flow | NOT TESTED | 05 |
| Migration/backup/restore trên IndexedDB thực và lỗi giữa transaction | NOT TESTED | 04 |
| OAuth, Google Calendar/Tasks và Drive với tài khoản thật | NOT TESTED | 04, 06, 07 |
| Chrome/Edge/Firefox/Safari và Android/Windows cài PWA thật | NOT TESTED | 07 |
| Accessibility bằng công cụ chuyên dụng và screen reader | NOT TESTED | 08 |
| Tải, bundle budget và trace 60 fps | NOT TESTED | 08, 09 |
| Coverage định lượng và chất lượng test UI | NOT TESTED | 09 |
| Xác minh độc lập ngoài phase do cùng agent tạo | NOT TESTED | 10, 13 |

## 7. Câu hỏi cần chủ dự án quyết định

Các câu hỏi nguồn vẫn nằm ở `docs/01-project/TODO.md`; Phase 01 không tự thay quyết định. Khi một phase cần chọn cách diễn giải để tiếp tục, câu hỏi và giả định phải được ghi vào `QA/02-OPEN-DECISIONS.md` theo PROTOCOL §2.

## 8. Definition of Done của Phase 01

- Trạng thái thực tế, stack và ranh giới kiến trúc: **PASS** — đối chiếu code, package và tài liệu.
- Phân loại tính năng đã có/chưa có và giới hạn kiểm tra: **PASS** — bảng ở mục 3 và 6.
- Trạng thái build/test/lint: **PASS** — bảng lệnh ở mục 4 có kết quả thật.
- Rủi ro tối thiểu 10 nhóm: **PASS** — `QA/02-RISK-REGISTER.md`.
- Kế hoạch đủ 13 phase và phụ thuộc: **PASS** — `QA/03-QUALITY-PLAN.md`.
- Issue Tracker đúng schema, chưa thêm finding chưa được vai trò xác minh: **PASS** — `QA/04-ISSUE-TRACKER.md`.

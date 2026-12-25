# Requirements Audit

> **Cập nhật:** 21/12/2026 · **Phase:** 02 · **Chế độ:** AUDIT

## 1. Phạm vi và bằng chứng

Đã đối chiếu `docs/01-project/PRD.md`, `docs/02-requirements/User-Stories.md`, `FR.md`, `SRS.md`, `NFR.md`, `docs/07-testing/Test-Cases.md`, `Test-Plan.md`, `TODO.md`, các ADR 001–008 và mã trong `src/`. Phase 01 đã chạy `npm run build`, `npm test`, `npm run test:tz`, `npm run design:lint` và `npm run test:qa`; Phase 02 không dùng kết quả đó để tuyên bố các luồng nghiệp vụ đã pass.

## 2. Kết luận

Các nhóm yêu cầu chính có mã Story → FR → Test Case và phần lớn đã có mô-đun triển khai tương ứng. Tuy nhiên, traceability chưa đủ để kết luận đạt vì test hiện chủ yếu là unit/fake API, E2E treo trong phiên audit và các thiết bị/tài khoản thật chưa được kiểm. Có hai nhóm gap đã xác minh: cấu trúc thư mục trong ADR/kiến trúc không khớp source thực tế (QA-001), và Drive sync mới có foundation, chưa được nối vào UI/hook của app (QA-002). Tài liệu test còn ca PHP/MySQL/API trái với kiến trúc v1 (QA-004), gây nhiễu phạm vi kiểm thử.

## 3. Các finding đã xác minh

| ID | Severity | Status | Bằng chứng | Ảnh hưởng | Đề xuất |
|---|---|---|---|---|---|
| QA-001 | Medium | Open | `ADR/002-react-vite-typescript.md:21`, `docs/04-architecture/ARCHITECTURE.md:35-41` mô tả `src/app`, `src/features`, `src/test`; `rg --files src` cho thấy app dùng `src/App.tsx`, `src/components/`, `src/lib/`, `src/shared/` và không có ba thư mục được mô tả | Người phát triển và test không có cùng bản đồ module; có thể đặt code/test sai tầng | Chủ dự án cần chọn: cập nhật tài liệu cấu trúc theo source hiện tại hoặc mở task refactor; không tự refactor trong audit |
| QA-002 | High | Open | `ADR/007-drive-appdata-sync.md:3` và `TODO.md:75-80` ghi UI/auto-sync còn mở; `src/data/driveSync.ts:270` định nghĩa `syncDrive`, nhưng `rg -n "syncDrive" src` chỉ có module và test, không có component/hook gọi từ `src/App.tsx` | Mục tiêu dữ liệu khớp Android/Windows chưa là luồng người dùng hoàn chỉnh; release G14 không thể coi là đạt | Gắn UI trạng thái/nút sync và lifecycle theo quyết định owner; thêm E2E/tài khoản thử trước release |
| QA-003 | Low | NeedsDecision | `docs/02-requirements/FR.md:186-187` dùng `FR-UX-005` cho cả search và network indicator; `Test-Cases.md:181` cũng gộp hai hành vi vào một mã | Traceability và báo cáo lỗi có thể trỏ sai yêu cầu | Chủ dự án xác nhận mã riêng cho network indicator, rồi cập nhật FR/story/test case trong một thay đổi tài liệu |
| QA-004 | Medium | Open | `docs/07-testing/Test-Cases.md:162-163,203,206,212` còn test gọi API/401/422/SQL/schema MySQL/InfinityFree; trong khi `ADR/003-no-backend-v1.md:11`, `NFR.md:102` chốt không có PHP/MySQL/server runtime | QA có thể chạy sai hệ thống hoặc báo lỗi giả; tiêu chí acceptance bị trộn giữa prototype và v1 | Đánh dấu các ca di sản là không áp dụng hoặc viết lại theo UI/Repository/Google API v1; giữ lịch sử riêng nếu cần |
| QA-005 | Medium | NeedsDecision | `SRS.md:70` BR-07 nói tối đa 730 lần/chuỗi và chỉ sinh trong khoảng xem; `QA/00-KNOWN-LEADS.md:L-01-L-02` ghi semantics chuỗi không có ngày kết thúc và COUNT+EXDATE chưa rõ ý định; test hiện có expected fail | Cùng một yêu cầu có thể được hiểu là giới hạn dữ liệu, giới hạn hiển thị hoặc cả hai; behavior và Google sync dễ lệch | Chủ dự án chốt semantics unbounded/COUNT/EXDATE; Phase 04/05 xác minh implementation sau khi chốt |

## 4. Tính đầy đủ và nhất quán

### Đã có cấu trúc tốt

- SRS có các nhóm CAL, EVT, REM, DSP, TSK, ACT, TRS, SYN, SET, CDN và bảng truy vết sang Story/FR/Test Case ở `SRS.md:106-132`.
- Quy tắc nghiệp vụ được mã hóa từ BR-01 đến BR-24 ở `SRS.md:70-91`; các ràng buộc quan trọng như timezone, inclusive end date, Task overdue, soft delete và Google mapping đều có câu chữ cụ thể.
- ADR 001/003/005/006/007/008 ghi các quyết định lớn về local-first, không backend, token memory-only, Drive và PWA.

### Điểm chưa đủ hoặc mâu thuẫn

- G14 Drive sync xuất hiện rõ trong PRD/ADR/TODO nhưng chưa có nhóm FR/SYN hoặc test case v1 độc lập cho snapshot Drive, tombstone, duplicate file, retry và conflict. Đây là phần của QA-002.
- `FR-UX-005` bị trùng mã, làm mất khóa định danh duy nhất của traceability (QA-003).
- Test Plan/Cases mang di sản server dù tài liệu kiến trúc đã loại backend (QA-004).
- Các câu hỏi về chu kỳ sync, quyền `drive.appdata`, nhắc khi app đóng và quan hệ Drive sync với Google Calendar/Tasks vẫn ở `TODO.md:11-16`; không được tự biến đề xuất thành requirement bắt buộc.
- NFR có yêu cầu host tĩnh/GitHub Pages nhưng chưa có evidence production origin/OAuth redirect; trạng thái là `NOT TESTED`, không phải pass.

## 5. Quy tắc và trạng thái cần bao phủ

| Nhóm quy tắc | Biên/ngoại lệ cần kiểm | Trạng thái phase 02 |
|---|---|---|
| BR-01/02 | Asia/Ho_Chi_Minh, ngày/giờ/tuần cố định, máy ngoài timezone | NOT TESTED |
| BR-05 | soft delete, restore, purge 90 ngày, permanent delete, child task | NOT TESTED |
| BR-06/07/08 | inclusive all-day end; RRULE/RDATE/EXDATE; 730; ba phạm vi sửa/xóa | NOT TESTED; QA-005 NeedsDecision |
| BR-09/10 | 5 reminder, 0–40320, app-open reminder vs Google notification | NOT TESTED |
| BR-11/12/13/14 | deadline exact second, status derived, one-level child, delete cascade | NOT TESTED |
| BR-15 | Activity types, duration, cancel and multiple In Progress | NOT TESTED |
| BR-16/17/18/19/20 | LWW, Google date-only task, local due time, initial range, unlink | NOT TESTED; mock tests do not prove real API |
| BR-21/22 | countdown boundaries and Eisenhower flags | NOT TESTED |
| BR-24 | PIN local UI lock vs data-at-rest boundary | NOT TESTED; security phase owns threat assessment |

## 6. Điều cần mang sang phase sau

- Phase 04/05 phải dùng requirement IDs, không dùng riêng L-01/L-02, và chỉ thêm finding vào tracker sau khi có repro.
- Phase 06/07 phải tách Google Calendar/Tasks khỏi Drive sync; token memory-only không chứng minh OAuth thật.
- Phase 08/09 phải lập test cho duplicate `FR-UX-005` sau khi owner chốt mã.
- Phase 11 phải không tuyên bố `RELEASE` khi QA-002 hoặc finding High tương đương còn Open.

## 7. Definition of Done

- Tài liệu cốt lõi đã đối chiếu: **PASS** — mục 1 và bằng chứng từng finding.
- Module chính và rule quan trọng đã truy vết: **PASS** — `QA/02-TRACEABILITY-MATRIX.md`.
- Gap/mâu thuẫn có ID, severity, evidence, impact, proposal: **PASS** — QA-001 đến QA-005 và tracker.
- Câu hỏi chưa chốt tách riêng: **PASS** — `QA/02-OPEN-DECISIONS.md`.
- Hành vi nghiệp vụ toàn bộ đã được kiểm chứng: **NOT TESTED** — thuộc phase 04–09.

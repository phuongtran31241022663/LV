# Risk Register

> **Cập nhật:** 21/12/2026 · **Phase:** 01 · **Chế độ:** AUDIT

## Cách xếp hạng

Mức rủi ro là đánh giá discovery, không phải finding đã xác minh. `Likelihood` và `Impact` dùng thấp/vừa/cao; `Exposure` là kết quả tổng hợp có xét phạm vi và khả năng phát hiện/phục hồi. Các mục xuất phát từ `QA/00-KNOWN-LEADS.md` vẫn là giả thuyết cho đến khi vai trò được giao tái hiện.

| ID | Nhóm | Rủi ro và bằng chứng | Likelihood | Impact | Exposure | Khả năng phát hiện/phục hồi | Chủ trì phase | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| R-01 | Data Integrity | Recurrence không có ngày kết thúc có thể mất occurrence sau giới hạn; L-01 đã có `src/lib/rrule.regression.test.ts` dạng expected fail | Vừa | Cao | Cao | Test miền phát hiện được; dữ liệu đã lưu không tự phục hồi | 04, 05 | NOT TESTED toàn bộ; cần xác minh |
| R-02 | Data Integrity | Import backup được mô tả là merge nhưng `src/data/backup.ts:97-126` cần kiểm tra có xét `updatedAt` và tombstone hay không (L-03) | Vừa | Cao | Cao | Có thể tái hiện bằng repository fake; phục hồi phụ thuộc bản backup | 04 | NOT TESTED |
| R-03 | Data Integrity | `applyMergedSnapshot` ghi nhiều store trong sync; crash giữa chừng có thể để trạng thái một phần (L-04) | Thấp/vừa | Cao | Vừa/cao | Khó phát hiện nếu không có fault injection; cần transaction/retry review | 04 | NOT TESTED |
| R-04 | Sync Correctness | Hai thiết bị tạo file Drive lần đầu có thể tạo file trùng; adapter chỉ chọn file mới nhất (L-06) | Vừa | Cao | Cao | Chỉ thấy khi chạy cạnh tranh với Drive thật hoặc test mô phỏng | 04, 07 | NOT TESTED |
| R-05 | Sync Reliability | Retry của upload/điều phối sync và biến lỗi cuối có thể xử lý sai (L-05/L-06) | Vừa | Vừa/cao | Vừa | Unit fake có thể bắt; mạng thật chưa có | 07 | NOT TESTED |
| R-06 | Functional Correctness | COUNT + EXDATE và giới hạn 730 có thể lệch RFC/ý định sản phẩm (L-01/L-02) | Vừa | Cao | Cao | Unit test có thể tái hiện; UI chưa có cảnh báo | 04, 05 | NOT TESTED; expected-fail hiện có |
| R-07 | Time/Locale | Code date/rrule dùng local timezone trong khi một số quy tắc cố định UTC+7 (L-09) | Vừa | Vừa | Vừa | `test:tz` hiện không bao phủ mọi biên; lỗi có thể chỉ lộ ở người dùng ngoài múi giờ | 05, 08 | NOT TESTED |
| R-08 | Security | PIN khóa UI nhưng không mã hóa IndexedDB; lockout nằm ở localStorage và PIN là số (L-08) | Vừa | Vừa/cao | Vừa/cao | Rà soát code phát hiện; không có kẻ tấn công thật cần thử | 06 | NOT TESTED; giới hạn mô hình đe dọa |
| R-09 | Security/Privacy | Google/Drive thật, scope consent và origin production chưa được kiểm; token memory-only có unit test nhưng chưa có phiên OAuth thật | Vừa | Cao | Cao | Chỉ kiểm đủ bằng tài khoản thử và review cấu hình | 06, 07 | NOT TESTED |
| R-10 | Compatibility | Chỉ có project Chromium; E2E hiện treo trong phiên; Safari/Firefox/Edge, Android/Windows thật chưa kiểm | Cao | Cao | Cao | Có thể phát hiện bằng ma trận browser/device; chưa có môi trường đủ | 07 | NOT TESTED |
| R-11 | Accessibility | TODO ghi còn label form không liên kết `for`/`id`, screen reader chưa audit | Vừa | Vừa/cao | Vừa | Axe/manual keyboard/screen reader phát hiện được; chưa chạy | 08 | NOT TESTED |
| R-12 | Performance | Chưa có coverage hiệu năng, bundle budget, trace 60 fps hoặc test dữ liệu lớn; merge có `.find` trong vòng lặp (L-07) | Vừa | Vừa | Vừa | Benchmark dễ tái hiện nếu có kịch bản; hiện chưa đo | 08, 09 | NOT TESTED |
| R-13 | Regression/Maintainability | Có 15 test files nhưng chưa có coverage/Testing Library/fake-indexeddb; `design:lint` có 31 warning | Cao | Vừa | Vừa | CI/unit phát hiện một phần; warning chưa chặn build | 03, 09 | NOT TESTED |
| R-14 | Release Readiness | Google/Drive thật, PWA cài thật, browser matrix và production GitHub Pages còn chưa xác minh | Cao | Cao | Cao | Gate cuối có thể chặn release; hiện không có bằng chứng pass | 07, 10, 13 | NOT TESTED |
| R-15 | Documentation | `MEMORY.md`/`Test-Report.md` có lịch sử cũ và số liệu cần đối chiếu; tài liệu di sản PHP còn trong Test Plan | Vừa | Thấp/vừa | Thấp/vừa | Review tài liệu phát hiện được; không trực tiếp làm mất dữ liệu | 01, 02, 11 | NOT TESTED |

## Ưu tiên xử lý

1. **P0/P1:** R-01, R-02, R-04, R-06, R-09, R-10, R-14 — xác minh data/sync và giới hạn phát hành trước.
2. **P1/P2:** R-03, R-05, R-07, R-08, R-11 — cần bằng chứng trước khi kết luận an toàn hoặc tương thích.
3. **P2:** R-12, R-13, R-15 — cải thiện độ tin cậy, khả năng duy trì và chất lượng hồ sơ.

## Quy tắc chuyển thành finding

Không thêm `QA-NNN` chỉ vì một dòng trong bảng này. Vai trò phụ trách phải có file:dòng, lệnh/test tái hiện hoặc lý do `NOT TESTED`/`BLOCKED`; sau đó mới thêm đúng một dòng vào `QA/04-ISSUE-TRACKER.md` theo PROTOCOL §6. Nếu giả thuyết không đúng, báo cáo phải ghi `Rejected` kèm bằng chứng và lý do.

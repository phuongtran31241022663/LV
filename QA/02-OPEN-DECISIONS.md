# Open Decisions From Phase 02

> **Cập nhật:** 21/12/2026 · **Phase:** 02 · **Chế độ:** AUDIT

Các câu hỏi dưới đây được ghi lại để không tự chọn thay chủ dự án. Audit tiếp tục với giả định tạm thời nêu ở cột cuối; giả định không biến thành yêu cầu hoặc quyết định kiến trúc.

| ID | Câu hỏi cần chủ dự án quyết định | Nguồn | Giả định tạm thời để tiếp tục | Ảnh hưởng |
|---|---|---|---|---|
| OD-01 | G14 Drive sync có chạy song song với Google Calendar/Tasks hay chỉ giữ một kênh? | `docs/01-project/TODO.md:14`, `ADR/007:70` | Xem là hai kênh độc lập; không tự xóa Google sync và không coi Drive đã hoàn chỉnh | Requirement/architecture, release |
| OD-02 | Chu kỳ sync khi app mở chính thức là bao lâu? | `TODO.md:11,20` | Dùng 15 phút chỉ như giá trị hiện tại; phase không thay đổi mã hoặc chốt chính thức | UX, reliability |
| OD-03 | `drive.appdata` cần quy trình xét duyệt/quyền nào trước production? | `TODO.md:15`, `ADR/007:69` | Ghi `NOT TESTED`; không thử account thật hay tuyên bố production-ready | Security/release |
| OD-04 | Có cần nhắc khi app đóng trên Android hay giữ app-open-only? | `TODO.md:13`, `ADR/008` | Giữ phạm vi app-open-only trong audit vì không có server/native notification | Functional scope |
| OD-05 | `FR-UX-005` thứ hai (network indicator) sẽ được đổi mã nào? | `FR.md:186-187`, `Test-Cases.md:181` | Không tự đổi mã; báo cáo dùng finding QA-003 và không tạo test trace sai | Traceability |
| OD-06 | RRULE không có `UNTIL`/`COUNT` và COUNT+EXDATE phải hiểu thế nào trong giới hạn 730? | `SRS.md:70`, `QA/00-KNOWN-LEADS.md:L-01-L-02` | Chỉ ghi expected behavior sau khi owner chốt; Phase 04/05 tái hiện cả hai cách | Functional/data |
| OD-07 | Cấu trúc `src/app`/`src/features`/`src/test` trong ADR là target bắt buộc hay tài liệu cũ? | `ADR/002:21`, `ARCHITECTURE.md:35-41`, source tree | Xem source hiện tại là implementation để audit; không refactor trong audit; QA-001 giữ mở | Maintainability |
| OD-08 | Các test case PHP/MySQL/InfinityFree có được archive khỏi v1 hay rewrite hoàn toàn? | `Test-Cases.md:162-212`, ADR 003/NFR-HOST | Tạm đánh dấu di sản, không chạy và không dùng làm release evidence; QA-004 | Test scope |

## Quy tắc tiếp tục

- Phase 04–10 phải ghi mọi giả định khác với bảng này ngay trong báo cáo của mình.
- Không được chuyển `NeedsDecision` thành `Fixed`, `Verified` hoặc `Accepted-Risk` nếu chưa có hành động của chủ dự án.
- Nếu câu hỏi làm phase không thể kiểm thử hợp lệ, deliverable phải ghi `BLOCKED` và dùng `npm run qa:block`; không giả vờ `PASS`.

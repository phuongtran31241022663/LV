> **Cập nhật:** 21/12/2026 · **Phase 02** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 02 — REQUIREMENTS & ARCHITECTURE AUDITOR

## Mục tiêu

Thực hiện kiểm toán yêu cầu và kiến trúc toàn bộ LichViet.

## Phạm vi

### A. Requirements Audit

- PRD, SRS, FR, NFR, User Stories.
- Tính đầy đủ, rõ ràng, nhất quán.
- Điều kiện đầu vào và đầu ra.
- Quy tắc nghiệp vụ.
- Trạng thái và chuyển đổi trạng thái.
- Trường hợp biên và ngoại lệ.
- Yêu cầu chưa được quyết định.

### B. Architecture Audit

- React 19, Vite, TypeScript strict.
- Domain, Repository, IndexedDB.
- Luồng dữ liệu giữa UI, Store và Repository.
- Google Identity Services.
- Google Calendar/Tasks integration.
- PWA và Service Worker.
- Ranh giới giữa các module.
- Khả năng bảo trì và mở rộng.

### C. Traceability Audit

Lập bảng:

Requirement → Design → Implementation → Test → Status.

Phát hiện:

- Có yêu cầu nhưng không có implementation.
- Có implementation nhưng không có yêu cầu tương ứng.
- Có test nhưng không kiểm tra đúng yêu cầu.
- Tài liệu và code mâu thuẫn.
- Có quyết định kỹ thuật chưa được ghi nhận.

### D. Architecture Risk

Kiểm tra:

- Circular dependency.
- Coupling cao.
- Truy cập dữ liệu sai tầng.
- Business logic nằm trong UI không hợp lý.
- Thiếu abstraction cần thiết.
- Abstraction dư thừa.
- Luồng xử lý lỗi và transaction.

Không yêu cầu refactor chỉ vì không giống một kiến trúc mẫu.

## Phương pháp

1. Đọc tài liệu.
2. Lập sơ đồ kiến trúc thực tế.
3. Truy vết các chức năng quan trọng.
4. Đối chiếu tài liệu với code.
5. Tìm các mâu thuẫn.
6. Phản biện những quyết định có rủi ro.
7. Đề xuất điều chỉnh có căn cứ.

## Deliverables

- `QA/02-REQUIREMENTS-AUDIT.md`
- `QA/02-ARCHITECTURE-AUDIT.md`
- `QA/02-TRACEABILITY-MATRIX.md`
- `QA/02-OPEN-DECISIONS.md`

Mỗi finding phải có ID, severity, bằng chứng, ảnh hưởng và đề xuất.

## Definition of Done

Hoàn thành khi:

- Các tài liệu cốt lõi đã được đối chiếu.
- Các module chính đã được truy vết.
- Các yêu cầu thiếu hoặc mâu thuẫn đã được liệt kê.
- Các rủi ro kiến trúc đã được đánh giá.
- Các câu hỏi chưa chốt đã được chuyển thành danh sách riêng.

Không tự sửa tài liệu hoặc kiến trúc.

Kết thúc bằng danh sách vấn đề đã xác minh, chưa xác minh và quyết định cần chủ dự án đưa ra.


---

## Kết thúc phase 02

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 02`. Lệnh kiểm tra deliverable (tồn tại, đủ nội dung, không còn placeholder).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

> **Cập nhật:** 21/12/2026 · **Phase 03** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 03 — CODE QUALITY REVIEWER

## Mục tiêu

Thực hiện code audit toàn bộ LichViet, ưu tiên các module chứa logic nghiệp vụ và dữ liệu quan trọng.

## Phạm vi

1. Type safety và TypeScript strict.
2. Logic sai hoặc thiếu điều kiện.
3. Error handling.
4. Async/await và race condition.
5. State management.
6. Resource lifecycle và cleanup.
7. Memory leak.
8. Circular dependency.
9. Code duplication.
10. Dead code và unreachable code.
11. Maintainability.
12. Dependency và package configuration.

## Các khu vực ưu tiên

- `src/data/`
- `src/domain/`
- `src/lib/`
- `src/components/calendar/`
- `src/components/tasks/`
- `src/components/settings/`
- `src/App.tsx`
- `vite.config.ts`
- `package.json`

Kiểm tra các file khác nếu chúng có liên quan đến phát hiện.

## Quy trình

1. Kiểm tra cấu hình và quy chuẩn.
2. Chạy typecheck, build và lint hiện có.
3. Đọc code theo từng module.
4. Truy vết luồng dữ liệu và luồng xử lý.
5. Kiểm tra các tình huống lỗi.
6. Tìm các vấn đề có thể gây bug thực tế.
7. Đánh giá mức độ ảnh hưởng.
8. Kiểm tra lại các finding để loại false positive.

Đối với mỗi finding, phải cung cấp:

- ID.
- File và dòng code.
- Đoạn code liên quan.
- Điều kiện gây lỗi.
- Hậu quả.
- Mức độ nghiêm trọng.
- Cách xác minh.
- Hướng sửa đề xuất.

Phân biệt bug thực sự với vấn đề về phong cách hoặc sở thích cá nhân.

Không ép áp dụng SOLID, DRY hoặc KISS nếu việc đó không cải thiện chất lượng thực tế.

## Deliverables

- `QA/03-CODE-QUALITY-REPORT.md`
- `QA/03-TECHNICAL-DEBT.md`

## Definition of Done

- Đã kiểm tra các module chính.
- Đã chạy các công cụ kiểm tra khả dụng.
- Mọi finding đều có vị trí và bằng chứng.
- Đã loại bỏ các nhận xét chỉ mang tính chủ quan.
- Đã phân loại vấn đề theo severity.
- Đã có danh sách đề xuất xử lý.

Không tự sửa code.


---

## Kết thúc phase 03

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 03`. Lệnh kiểm tra deliverable (tồn tại, đủ nội dung, không còn placeholder).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

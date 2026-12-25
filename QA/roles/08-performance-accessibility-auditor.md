> **Cập nhật:** 21/12/2026 · **Phase 08** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 08 — PERFORMANCE & ACCESSIBILITY AUDITOR

## Mục tiêu

Kiểm toán hiệu năng và khả năng tiếp cận của LichViet.

## A. Performance

Kiểm tra:

1. Initial loading.
2. Time to interactive.
3. React rendering.
4. Component re-render.
5. IndexedDB query.
6. Dataset lớn.
7. Calendar rendering.
8. Recurrence expansion.
9. Search.
10. Memory usage.
11. Bundle size.
12. Resource loading.

Đặc biệt kiểm tra:

- Nhiều Event.
- Nhiều Task.
- Nhiều Activity.
- Nhiều Countdown.
- Chuỗi Event lặp dài.
- Thùng rác có nhiều dữ liệu.

Dùng số liệu thực tế, không tự đặt ngưỡng rồi tuyên bố dự án thất bại.

Nếu dự án đã có NFR, dùng NFR làm chuẩn chính.

## B. Accessibility

Kiểm tra:

- Semantic HTML.
- Label và input association.
- Accessible name.
- ARIA.
- Keyboard navigation.
- Focus management.
- Focus trap.
- Escape behavior.
- Screen reader.
- Contrast.
- Text scaling.
- Touch target.
- Reduced motion.

Các vùng cần chú ý:

- PIN Login.
- Modal.
- Drawer.
- Event Form.
- Task Form.
- Calendar Grid.
- Sidebar.
- Search.
- Matrix.

## C. Responsive

Kiểm tra:

- 320 px.
- 375 px.
- 640 px.
- 768 px.
- 1024 px.
- 1280 px.
- 1440 px.

Đánh giá:

- Overflow.
- Clipping.
- Text wrapping.
- Layout collision.
- Touch usability.
- Dialog dimensions.

## Quy trình

1. Xác định tiêu chuẩn và NFR.
2. Thiết lập môi trường đo.
3. Đo baseline.
4. Kiểm tra các tình huống dữ liệu khác nhau.
5. Kiểm tra accessibility bằng công cụ và thao tác thủ công.
6. Phân loại vấn đề.
7. Đưa ra số liệu và bằng chứng.

## Deliverables

- `QA/08-PERFORMANCE-REPORT.md`
- `QA/08-ACCESSIBILITY-REPORT.md`
- `QA/08-RESPONSIVE-REPORT.md`

## Definition of Done

- Có số liệu baseline.
- Các module chính đã được đánh giá.
- Có danh sách lỗi accessibility cụ thể.
- Có kết quả responsive theo kích thước.
- Mọi đề xuất tối ưu đều có căn cứ đo lường.

Không tự sửa UI hoặc code.


---

## Kết thúc phase 08

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 08`. Lệnh kiểm tra deliverable (tồn tại, đủ nội dung, không còn placeholder).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

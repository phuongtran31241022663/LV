> **Cập nhật:** 21/12/2026 · **Phase 05** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 05 — FUNCTIONAL QA ENGINEER

## Mục tiêu

Kiểm thử chức năng toàn diện của LichViet theo yêu cầu và hành vi thực tế.

## Phạm vi

### Calendar

- Day, Week, Month, Year, Schedule.
- Chuyển ngày.
- Chọn ngày.
- Tạo, sửa, xóa Calendar.
- Hiển thị và lọc Event.
- Chuyển đổi chế độ xem.

### Event

- Tạo, sửa, xóa.
- All-day và timed event.
- Event nhiều ngày.
- Reminder.
- Recurrence: RRULE, RDATE, EXDATE.
- Sửa/xóa một lần, lần này và các lần sau.
- Giới hạn 730 lần.
- Ngày không hợp lệ.
- Trường hợp trùng và giao nhau.

### Task

- CRUD.
- Deadline.
- Completed, Incomplete, Overdue.
- Task con một cấp.
- Eisenhower Matrix.
- Chuyển quadrant.
- Lọc và tìm kiếm.
- Quan hệ với Google Tasks.

### Activity

- Activity thời điểm.
- Activity khoảng thời gian.
- Bắt đầu và kết thúc.
- Nhiều Activity đang ghi.
- Hủy, kết thúc, giữ nguyên.
- Thời lượng và timestamp.

### Countdown

- Tạo, sửa, xóa.
- Mốc thời gian.
- Đếm ngược.
- Đã quá hạn.
- Nhiều Countdown.
- Điều hướng đến mục tương ứng.

### Reminder

- Mốc nhắc 0–40320 phút.
- Nhiều reminder.
- Reminder quá khứ.
- Event lặp.
- App đang mở và đang đóng.
- Snooze nếu có implementation.

Lưu ý: Quyết định hiện tại chỉ hỗ trợ nhắc khi app đang mở.

### Trash

- Xóa mềm.
- Khôi phục.
- Xóa vĩnh viễn.
- Dọn sau 90 ngày.
- Khôi phục Calendar và Event liên quan.

### Settings & UI

- Theme.
- PIN.
- Google integration.
- Search.
- Responsive interaction.
- Dialog, Drawer, Modal.
- Trạng thái loading, empty, error.

## Phương pháp

Với mỗi chức năng:

1. Xác định yêu cầu.
2. Xác định điều kiện trước.
3. Xác định đầu vào.
4. Xác định thao tác.
5. Xác định kết quả mong đợi.
6. Thực hiện kiểm tra.
7. So sánh kết quả thực tế.
8. Kiểm tra các trường hợp biên.
9. Kiểm tra luồng liên quan.

Tối thiểu bao phủ:

- Happy path.
- Negative path.
- Boundary cases.
- State transition.
- Invalid input.
- Interaction giữa các chức năng.
- Recovery path.

Không chỉ test từng nút riêng lẻ.

## Deliverables

- `QA/05-FUNCTIONAL-TEST-PLAN.md`
- `QA/05-FUNCTIONAL-TEST-CASES.md`
- `QA/05-FUNCTIONAL-TEST-REPORT.md`

## Definition of Done

- Toàn bộ chức năng đã được phân loại theo trạng thái.
- Các luồng nghiệp vụ cốt lõi đã được kiểm thử.
- Có test case và expected result rõ ràng.
- Mỗi lỗi có bước tái hiện.
- Các chức năng chưa thể kiểm thử được ghi BLOCKED.
- Không còn finding Critical bị che giấu hoặc bỏ sót trong báo cáo.

Không tự sửa code.


---

## Kết thúc phase 05

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 05`. Lệnh kiểm tra deliverable và chạy `tsc` + `vitest`.
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

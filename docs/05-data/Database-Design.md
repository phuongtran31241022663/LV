# Thiết kế cơ sở dữ liệu

> **Cập nhật:** 24/12/2026 · **Liên quan:** [Từ điển dữ liệu](Data-Dictionary.md) · [Schema](Schema.md)

> **Trạng thái:** Thiết kế MySQL/PHP lịch sử. Không phản ánh kho dữ liệu v1; v1 dùng IndexedDB qua `Repository`. Giữ lại để tham chiếu di sản và sẽ loại bỏ khi hoàn tất chuyển đổi tài liệu.

Thực thể, quan hệ và quyết định thiết kế. Script chạy được: [schema.sql](schema.sql) (nguồn sự thật). Ý nghĩa cột: [Data-Dictionary.md](Data-Dictionary.md). Việc chưa làm: [TODO.md](../01-project/TODO.md).

## 1. Nguyên tắc

1. **Một người dùng:** không có bảng `users`; `app_settings` chỉ một dòng. Mật khẩu cố định nằm ở cấu hình ngoài DB (hash), phiên do PHP quản lý.
2. **Bám sát Google** để đồng bộ hai chiều không mất dữ liệu: Event lưu `recurrence` nguyên bản (RFC 5545), `google_etag`, `google_updated_at`; ngoại lệ chuỗi lặp ở `event_overrides`.
3. **Xóa mềm** bằng `deleted_at`; dọn sau 90 ngày.
4. **Giờ Việt Nam:** cột thời gian bản ghi lưu UTC+7 (`SET time_zone = '+07:00'`); giờ Event lưu theo `time_zone` của Event.
5. **Trạng thái tính, không lưu:** Overdue của Task tính trong view `v_tasks`; `duration_min` của Activity là cột sinh.
6. **Ràng buộc ở DB khi ép được** (`CHECK`, khóa ngoại); quy tắc liên hàng (tối đa 5 nhắc/Event, Task một cấp) kiểm ở PHP.

## 2. Quan hệ

```mermaid
erDiagram
  google_accounts ||--o{ calendars : "sở hữu"
  google_accounts ||--o{ task_lists : "sở hữu"
  google_accounts |o--o| app_settings : "mặc định"
  calendars ||--o{ events : "chứa"
  events ||--o{ event_overrides : "ngoại lệ"
  events ||--o{ event_reminders : "nhắc"
  events |o--o{ events : "tách chuỗi"
  task_lists |o--o{ tasks : "chứa"
  tasks |o--o{ tasks : "Task con"
  activities
  login_attempts
```

`activities` và `login_attempts` độc lập. Tổng: 10 bảng, 2 view (`v_tasks`, `v_task_progress`), 9 khóa ngoại.

## 3. Bảng

| Bảng | Vai trò |
|---|---|
| `login_attempts` | Đếm lần đăng nhập sai theo IP để khóa tạm (sai > 5 lần/15 phút) |
| `google_accounts` | Tài khoản Google để đồng bộ (không dùng đăng nhập); token mã hóa ở PHP |
| `app_settings` | Cài đặt, đúng một dòng |
| `calendars` | Nhóm Event; `is_default` = "Chưa phân loại" của mỗi tài khoản |
| `events` | Event và dòng chủ của chuỗi lặp. Tên cột tiếng Việt (`ca_ngay`, `ngay_bat_dau`…) kế thừa từ ghi chú gốc |
| `event_overrides` | Ngoại lệ một lần xuất hiện: NULL = kế thừa, `status='cancelled'` = xóa lần đó |
| `event_reminders` | Mốc nhắc (đơn vị phút/giờ/ngày/tuần, ≤ 40320 phút) |
| `task_lists` | Danh sách Task bên Google; lưu `tasks_updated_min` làm mốc đồng bộ |
| `tasks` | Task và Task con; `due_time` NULL = chỉ có ngày |
| `activities` | Bản ghi hoạt động `point`/`range`, trạng thái chặt bằng `CHECK` |

## 4. Quyết định chính

**Thời gian Event.** Có giờ: `gio_bat_dau`/`gio_ket_thuc` là giờ trên tường theo `time_zone`; khi kiểm `end ≥ start` phải quy về mốc thực. Cả ngày: `ca_ngay = 1`, `gio_*` NULL, `ngay_ket_thuc` là **ngày cuối, tính cả ngày đó**; khi đẩy Google thì `end.date = ngay_ket_thuc + 1`.

**Chuỗi lặp.** Lưu RRULE/RDATE/EXDATE nguyên bản (không DTSTART), trần 730 lần ("không giới hạn" không ghi `COUNT`, trần áp dụng khi khai triển). Sửa "chỉ lần này" → `event_overrides`; "lần này và sau" → tách chuỗi (`split_from_id`) trong một transaction; "toàn bộ" → sửa dòng chủ.

**Task.** Một cấp (PHP kiểm `parent_id`). Xóa mềm cha thì xóa mềm con cùng `deleted_at`; khôi phục cha thì khôi phục con trùng `deleted_at`. Quá hạn: chỉ ngày → từ 00:00 ngày kế tiếp; có giờ → khi `NOW() >` hạn.

**Activity.** `in_progress` và `cancelled` không có giờ kết thúc; `completed` bắt buộc có. Cho phép kết thúc sang ngày khác.

**Chống nhân đôi.** `UNIQUE (calendar_id, google_event_id)`, `(task_list_id, google_task_id)`, `(google_account_id, google_calendar_id)`. ID Google dùng `ascii_bin` (phân biệt hoa/thường).

**Ngắt liên kết Google.** `ON DELETE CASCADE` xóa Calendar và Event (cả task_lists và Task), không qua Thùng rác; giao diện phải hỏi xác nhận trước.

## 5. Chỉ mục chính

| Bảng | Chỉ mục | Phục vụ |
|---|---|---|
| `events` | `(deleted_at, ngay_bat_dau, ngay_ket_thuc)` | Xem lịch theo khoảng |
| `event_overrides` | `(event_id, original_start)`, `(ngay_bat_dau, ngay_ket_thuc)` | Tìm ngoại lệ |
| `tasks` | `(deleted_at, status)`, `due_date`, `parent_id` | Danh sách, lọc quá hạn, Task con |
| `activities` | `(deleted_at, start_date)`, `status` | Danh sách theo ngày |
| `login_attempts` | `(ip, attempted_at)` | Đếm lần sai |

## 6. Vòng đời dữ liệu

| Sự kiện | Hành động |
|---|---|
| Xóa Event/Task/Activity | `deleted_at = NOW()` (Task cha kéo theo con cùng thời điểm) |
| Khôi phục | `deleted_at = NULL` |
| Dọn Thùng rác | Xóa vĩnh viễn bản ghi quá 90 ngày **và** đã đẩy lệnh xóa lên Google (hoặc không có ID Google). Hosting không có cron nên việc này chạy khi người dùng dùng app |
| Xóa Calendar | Event của nó vào Thùng rác trước |
| Ngắt liên kết | `DELETE google_accounts` → cascade |

## 7. Sao lưu *(đề xuất)*

`mysqldump` thủ công định kỳ, giữ ít nhất 3 bản (hosting miễn phí không đảm bảo sao lưu).

## Tài liệu tham khảo

- R10 — MySQL 8.0 — CHECK constraints

Đường dẫn đầy đủ: [Techstack — Tài liệu tham khảo](../04-architecture/Techstack.md#tài-liệu-tham-khảo).

# Từ điển dữ liệu

> **Cập nhật:** 18/12/2026 · **Liên quan:** [schema.sql](schema.sql) · [Thiết kế CSDL](Database-Design.md)

> **Trạng thái:** Từ điển dữ liệu MySQL/PHP lịch sử, không phải schema v1. Kiểu dữ liệu đang dùng được định nghĩa trong `src/domain/entities.ts`.

Ý nghĩa từng cột trong [schema.sql](schema.sql). Quan hệ giữa các bảng: [Database-Design](Database-Design.md).

**Quy ước:** khóa chính `id` là `BIGINT UNSIGNED AUTO_INCREMENT` · thời gian bản ghi là `DATETIME(3)` giờ Việt Nam · ID Google lưu `ascii_bin` · xóa mềm: `deleted_at` khác NULL nghĩa là đang ở Thùng rác (giữ 90 ngày).

## Mục lục

- [`login_attempts`](#login_attempts) — Đếm lần đăng nhập sai theo IP để khóa tạm (chống dò mật khẩu).
- [`google_accounts`](#google_accounts) — Tài khoản Google dùng để đồng bộ (không dùng để đăng nhập web).
- [`app_settings`](#app_settings) — Cài đặt ứng dụng — đúng một dòng (id = 1).
- [`calendars`](#calendars) — Calendar; một Calendar chứa nhiều Event.
- [`events`](#events) — Event, bám sát Google Calendar Events resource; gồm cả chuỗi lặp (dòng chủ).
- [`event_overrides`](#event_overrides) — Ngoại lệ của một lần xuất hiện trong chuỗi lặp (sửa/xóa "chỉ lần này").
- [`event_reminders`](#event_reminders) — Mốc nhắc của Event (tối đa 5 mốc/Event, ≤ 40320 phút).
- [`task_lists`](#task_lists) — Danh sách Task bên Google Tasks (mốc đồng bộ updatedMin theo từng list).
- [`tasks`](#tasks) — Task và Task con (một cấp).
- [`activities`](#activities) — Bản ghi hoạt động (Thời điểm / Khoảng thời gian).
- [Phụ lục A. View](#phụ-lục-a-view) — `v_tasks`, `v_task_progress`.
- [Phụ lục B. Miền giá trị (enum)](#phụ-lục-b-miền-giá-trị-enum) — giá trị cho phép của các cột enum.

## login_attempts

Đếm lần đăng nhập sai theo IP để khóa tạm (chống dò mật khẩu).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `ip` | VARCHAR(45) | có | Địa chỉ IP (IPv4/IPv6) của lần đăng nhập |
| `attempted_at` | DATETIME | có | Thời điểm thử đăng nhập |
| `success` | TINYINT(1) | có | 1 = thành công, 0 = sai mật khẩu |

## google_accounts

Tài khoản Google dùng để đồng bộ (không dùng để đăng nhập web).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `email` | VARCHAR(255) | có | Email tài khoản Google (duy nhất) |
| `display_name` | VARCHAR(100) | — | Tên hiển thị |
| `refresh_token_enc` | TEXT | — | Refresh token đã mã hóa ở PHP (không lưu thô) |
| `last_synced_at` | DATETIME(3) | — | Lần đồng bộ Google gần nhất của bản ghi |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## app_settings

Cài đặt ứng dụng — đúng một dòng (id = 1).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | TINYINT UNSIGNED | có | Khóa chính tự tăng |
| `theme` | ENUM('light','dark','system') | có | Chủ đề giao diện |
| `default_view` | ENUM('day','week','month','year','schedule') | có | Chế độ xem lịch mặc định |
| `week_start` | TINYINT UNSIGNED | có | Ngày bắt đầu tuần: 1 = Thứ Hai, 0 = Chủ Nhật |
| `show_weekend` | TINYINT(1) | có | Hiển thị Thứ Bảy/Chủ Nhật |
| `use_24h` | TINYINT(1) | có | 1 = giờ 24, 0 = 12 giờ |
| `show_task_layer` | TINYINT(1) | có | Hiện lớp Task trên lịch |
| `default_event_reminder_min` | INT UNSIGNED | — | Nhắc mặc định (phút) cho Event có giờ; NULL = không nhắc |
| `default_task_reminder_time` | TIME | có | Giờ nhắc mặc định cho Task chỉ có ngày hạn |
| `default_google_account_id` | BIGINT UNSIGNED | — | Tài khoản mặc định cho Event mới |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## calendars

Calendar; một Calendar chứa nhiều Event.

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `google_account_id` | BIGINT UNSIGNED | — | Tài khoản Google sở hữu; NULL = chưa gắn |
| `name` | VARCHAR(100) | có | Tên hiển thị |
| `description` | VARCHAR(500) | — | Mô tả |
| `color` | ENUM('blue','green','coral','amber','pink','teal') | có | Tông màu (6 tông) |
| `is_visible` | TINYINT(1) | có | Bật/ẩn trên lưới lịch (BR-04) |
| `is_default` | TINYINT(1) | có | 1 = Calendar "Chưa phân loại" của tài khoản (BR-19) |
| `google_calendar_id` | VARCHAR(255) | — | ID Calendar bên Google |
| `events_sync_token` | VARCHAR(255) | — | syncToken để kéo Event tăng dần |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## events

Event, bám sát Google Calendar Events resource; gồm cả chuỗi lặp (dòng chủ).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `calendar_id` | BIGINT UNSIGNED | có | Calendar chứa Event (bắt buộc) |
| `title` | VARCHAR(255) | có | Tiêu đề |
| `description` | TEXT | — | Mô tả |
| `location` | VARCHAR(255) | — | Địa điểm |
| `status` | ENUM('confirmed','tentative','cancelled') | có | Trạng thái theo Google |
| `ca_ngay` | TINYINT(1) | có | 1 = cả ngày |
| `ngay_bat_dau` | DATE | có | Ngày bắt đầu |
| `ngay_ket_thuc` | DATE | có | Ngày kết thúc (cả ngày: ngày CUỐI, inclusive, đã chốt) |
| `gio_bat_dau` | TIME | — | Giờ bắt đầu (wall-clock trong time_zone); NULL nếu cả ngày |
| `gio_ket_thuc` | TIME | — | Giờ kết thúc; NULL nếu cả ngày |
| `time_zone` | VARCHAR(64) | có | Múi giờ IANA của giờ bắt đầu |
| `end_time_zone` | VARCHAR(64) | — | Múi giờ của giờ kết thúc; NULL = trùng time_zone |
| `busy_status` | ENUM('busy','free') | có | Bận/Rảnh (transparency) |
| `phan_loai` | ENUM('SU_KIEN') | có | Phân loại nội bộ (hiện chỉ 'SU_KIEN') |
| `event_type` | VARCHAR(32) | có | eventType của Google; khác 'default' ⇒ chỉ đọc |
| `recurrence` | MEDIUMTEXT | — | Các dòng RFC 5545 (RRULE/RDATE/EXDATE) nguyên bản; NULL = không lặp |
| `recur_until` | DATE | — | Ngày cuối có thể xuất hiện của cả chuỗi lặp (để lọc nhanh); NULL = không lặp/không giới hạn |
| `split_from_id` | BIGINT UNSIGNED | — | Chuỗi cũ mà chuỗi này tách ra ("lần này và các lần sau") |
| `google_event_id` | VARCHAR(1024) | — | ID Event bên Google (5–1024 ký tự) |
| `google_etag` | VARCHAR(255) | — | etag của Google; dùng If-Match khi ghi |
| `google_updated_at` | DATETIME(3) | — | Trường `updated` của Google (đã đổi sang giờ VN) |
| `last_synced_at` | DATETIME(3) | — | Lần đồng bộ Google gần nhất của bản ghi |
| `deleted_at` | DATETIME(3) | — | Thời điểm xóa mềm (Thùng rác); NULL = chưa xóa |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## event_overrides

Ngoại lệ của một lần xuất hiện trong chuỗi lặp (sửa/xóa "chỉ lần này").

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `event_id` | BIGINT UNSIGNED | có | Chuỗi lặp cha |
| `original_start` | DATETIME | có | Thời điểm gốc của lần xuất hiện bị ghi đè (wall-clock theo time_zone của chuỗi) |
| `status` | ENUM('confirmed','tentative','cancelled') | — | 'cancelled' = lần đó bị xóa; NULL = kế thừa |
| `title` | VARCHAR(255) | — | NULL = kế thừa; '' = xóa giá trị riêng |
| `description` | TEXT | — | NULL = kế thừa; '' = xóa |
| `location` | VARCHAR(255) | — | NULL = kế thừa; '' = xóa |
| `ca_ngay` | TINYINT(1) | — | NULL = kế thừa; 0/1 = đổi kiểu cả ngày/có giờ |
| `ngay_bat_dau` | DATE | — | Ngày bắt đầu mới của lần xuất hiện (nếu dời) |
| `ngay_ket_thuc` | DATE | — | Ngày kết thúc mới |
| `gio_bat_dau` | TIME | — | Giờ bắt đầu mới |
| `gio_ket_thuc` | TIME | — | Giờ kết thúc mới |
| `time_zone` | VARCHAR(64) | — | Múi giờ mới |
| `busy_status` | ENUM('busy','free') | — | Bận/Rảnh riêng của lần đó |
| `google_event_id` | VARCHAR(1024) | — | ID instance bên Google |
| `google_etag` | VARCHAR(255) | — | etag của Google; dùng If-Match khi ghi |
| `google_updated_at` | DATETIME(3) | — | Trường `updated` của Google (đã đổi sang giờ VN) |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## event_reminders

Mốc nhắc của Event (tối đa 5 mốc/Event, ≤ 40320 phút).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `event_id` | BIGINT UNSIGNED | có | Event sở hữu mốc nhắc |
| `so_luong` | INT UNSIGNED | có | Số lượng (kết hợp với don_vi; ≤ 40320 phút) |
| `don_vi` | ENUM('PHUT','GIO','NGAY','TUAN') | có | Đơn vị: PHUT=1, GIO=60, NGAY=1440, TUAN=10080 phút |
| `method` | ENUM('popup','email') | có | Kênh nhắc của Google; chỉ dùng 'popup' |

## task_lists

Danh sách Task bên Google Tasks (mốc đồng bộ updatedMin theo từng list).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `google_account_id` | BIGINT UNSIGNED | — | Tài khoản Google sở hữu list |
| `google_tasklist_id` | VARCHAR(255) | — | ID Task list bên Google |
| `title` | VARCHAR(1024) | có | Tên danh sách (≤ 1024 ký tự) |
| `tasks_updated_min` | DATETIME(3) | — | Mốc updatedMin cho lần kéo Task sau |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## tasks

Task và Task con (một cấp).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `task_list_id` | BIGINT UNSIGNED | — | Danh sách Google; NULL = Task chỉ có ở app |
| `parent_id` | BIGINT UNSIGNED | — | Task cha; NULL = Task cha/độc lập; có giá trị = Task con (một cấp) |
| `title` | VARCHAR(1024) | có | Tiêu đề (≤ 1024 ký tự) |
| `description` | TEXT | — | Mô tả |
| `color` | ENUM('blue','green','coral','amber','pink','teal') | — | Tông màu tùy chọn |
| `due_date` | DATE | — | Ngày hạn |
| `due_time` | TIME | — | Giờ hạn; NULL = chỉ có ngày |
| `is_important` | TINYINT(1) | có | Quan trọng (Eisenhower) |
| `is_urgent` | TINYINT(1) | có | Khẩn cấp (Eisenhower) |
| `status` | ENUM('incomplete','completed') | có | Chỉ 'incomplete'|'completed'; Overdue được tính (v_tasks) |
| `completed_at` | DATETIME | — | Thời gian hoàn thành thực tế; người dùng sửa được |
| `google_task_id` | VARCHAR(255) | — | ID Task bên Google |
| `google_etag` | VARCHAR(255) | — | etag của Google; dùng If-Match khi ghi |
| `google_updated_at` | DATETIME(3) | — | Trường `updated` của Google (đã đổi sang giờ VN) |
| `last_synced_at` | DATETIME(3) | — | Lần đồng bộ Google gần nhất của bản ghi |
| `deleted_at` | DATETIME(3) | — | Thời điểm xóa mềm (Thùng rác); NULL = chưa xóa |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## activities

Bản ghi hoạt động (Thời điểm / Khoảng thời gian).

| Cột | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | có | Khóa chính tự tăng |
| `title` | VARCHAR(255) | có | Tên hoạt động |
| `kind` | ENUM('point','range') | có | 'point' (Thời điểm) hoặc 'range' (Khoảng thời gian) |
| `start_date` | DATE | có | Ngày bắt đầu / ngày của thời điểm |
| `start_time` | TIME | — | Giờ bắt đầu (bắt buộc với range) |
| `end_date` | DATE | — | Ngày kết thúc |
| `end_time` | TIME | — | Giờ kết thúc |
| `note` | TEXT | — | Ghi chú |
| `status` | ENUM('in_progress','completed','cancelled') | — | in_progress | completed | cancelled; NULL với point |
| `duration_min` | INT (cột sinh VIRTUAL) | — | Cột sinh tự động: phút giữa bắt đầu và kết thúc (chỉ range đã completed) |
| `deleted_at` | DATETIME(3) | — | Thời điểm xóa mềm (Thùng rác); NULL = chưa xóa |
| `created_at` | DATETIME(3) | có | Thời điểm tạo (giờ VN, mili-giây) |
| `updated_at` | DATETIME(3) | có | Thời điểm cập nhật gần nhất; dùng so sánh Last-Write-Wins |

## Phụ lục A. View

| View | Mục đích | Cột thêm |
|---|---|---|
| `v_tasks` | Task kèm trạng thái hiệu lực | `effective_status`: `completed` / `incomplete` / `overdue` (BR-11, BR-12) |
| `v_task_progress` | Tiến độ Task cha | `total_subtasks`, `done_subtasks`, `progress_pct` (BR-13) |

## Phụ lục B. Miền giá trị (enum)

| Cột | Giá trị |
|---|---|
| `app_settings.theme` | light, dark, system |
| `app_settings.default_view` | day, week, month, year, schedule |
| `calendars.color`, `tasks.color` | blue, green, coral, amber, pink, teal |
| `events.status`, `event_overrides.status` | confirmed, tentative, cancelled |
| `events.busy_status` | busy, free |
| `event_reminders.don_vi` | PHUT, GIO, NGAY, TUAN |
| `event_reminders.method` | popup, email (chỉ dùng popup) |
| `tasks.status` | incomplete, completed (overdue được tính) |
| `activities.kind` | point, range |
| `activities.status` | in_progress, completed, cancelled (NULL với point) |

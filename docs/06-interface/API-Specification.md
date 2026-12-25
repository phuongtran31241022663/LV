# Đặc tả API REST

> **Cập nhật:** 18/12/2026 · **Liên quan:** [LLD](../04-architecture/LLD.md) · [Từ điển dữ liệu](../05-data/Data-Dictionary.md)

> **Trạng thái:** Tài liệu API PHP lịch sử, không thuộc kiến trúc v1 hiện tại. Ứng dụng G1–G11 không gọi các endpoint bên dưới; dữ liệu đi qua `Repository`/IndexedDB. Chỉ dùng tài liệu này để tham chiếu khi loại bỏ hoàn toàn di sản cũ.

Thiết kế API để giao diện nói chuyện với backend PHP. Trong `backend/` đã có: `GET /health`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET|PATCH /settings`, `GET|POST /calendars`, `PATCH /calendars/{id}`. Phần còn lại là **thiết kế**. Việc chưa làm: [TODO.md](../01-project/TODO.md).

## 1. Quy ước

| Mục | Quy ước |
|---|---|
| Gốc | `/api/v1`, cùng miền với giao diện |
| Định dạng | JSON UTF-8, tên trường `camelCase` |
| Xác thực | Cookie phiên (`HttpOnly`, `Secure`, `SameSite=Lax`). Mọi endpoint trừ `/health` và `/auth/*` yêu cầu đã đăng nhập, nếu không: `401` |
| Ngày giờ | Ngày `YYYY-MM-DD`; giờ `HH:mm`; mốc tuyệt đối ISO 8601 có offset. Múi giờ nghiệp vụ `Asia/Ho_Chi_Minh` |
| ID | Chuỗi số (`"123"`) |
| Phân trang | `?limit=` (mặc định 50, tối đa 200) và `?cursor=`; trả `{ "items": [...], "nextCursor": "..." }` |
| Xóa | Event, Task, Activity: xóa mềm vào Thùng rác (90 ngày) |

**Lỗi:**

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "…", "fields": [ { "field": "name", "message": "Bắt buộc" } ] } }
```

| HTTP | Khi nào |
|---|---|
| 400 | JSON hỏng |
| 401 | Chưa đăng nhập hoặc sai mật khẩu |
| 403 | Event chỉ đọc |
| 404 | Không có hoặc đã xóa |
| 409 | Xung đột phiên bản |
| 422 | Vi phạm quy tắc nghiệp vụ |
| 429 | Đăng nhập sai quá 5 lần/15 phút/IP |
| 502 | Google lỗi hoặc không với tới |
| 500 | Lỗi không đoán trước (không lộ chi tiết) |

## 2. Endpoint

**Xác thực**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| POST | `/auth/login` | Body `{ "password": "…" }`. Đúng → tạo phiên |
| POST | `/auth/logout` | Hủy phiên |
| GET | `/auth/me` | Phiên hiện tại |

**Cài đặt và Google**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET, PATCH | `/settings` | Cài đặt duy nhất: `theme`, `defaultView`, `weekStart`, `showWeekend`, `showTaskLayer`, `defaultEventReminderMin`, `defaultTaskReminderTime`, `defaultGoogleAccountId` |
| GET | `/google/accounts` | Tài khoản đã liên kết |
| GET | `/google/oauth/start`, `/google/oauth/callback` | Bắt đầu OAuth, nhận mã (lưu refresh token mã hóa) |
| DELETE | `/google/accounts/{id}?confirm=true` | Ngắt liên kết. Xóa Calendar, Event, danh sách Task và Task của tài khoản, không qua Thùng rác |

**Calendar**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET, POST | `/calendars` | Danh sách; tạo (`name`, `tone`) |
| PATCH | `/calendars/{id}` | Sửa tên/màu, bật/ẩn |
| DELETE | `/calendars/{id}` | Xóa; Event của nó vào Thùng rác |

**Event**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET | `/events?from=&to=&calendarId=` | Event đã **khai triển chuỗi lặp** trong khoảng; mỗi phần tử có `seriesId?`, `originalStart?` |
| POST | `/events` | Tạo |
| GET | `/events/{id}` | Chi tiết Event gốc |
| PATCH | `/events/{id}?scope=` | Sửa; `scope` = `this` \| `following` \| `all` (chỉ với chuỗi lặp, mặc định `all`; `this`/`following` cần `originalStart` trong body) |
| DELETE | `/events/{id}?scope=&originalStart=` | Xóa theo phạm vi |
| PUT | `/events/{id}/reminders` | Thay toàn bộ nhắc (≤ 5 mốc, 0–40320 phút, không trùng) |

Thân Event:

```json
{
  "title": "Họp nhóm đồ án",
  "calendarId": "3",
  "allDay": false,
  "start": "2026-12-14T10:00",
  "end": "2026-12-14T11:15",
  "location": "Phòng B3.204",
  "note": "Thống nhất tiến độ",
  "busy": "busy",
  "reminders": [10, 60],
  "recurrence": ["RRULE:FREQ=WEEKLY;COUNT=10"]
}
```

- Event cả ngày: `start`/`end` là ngày; `end` là **ngày cuối, tính cả ngày đó**.
- `recurrence` là mảng dòng RFC 5545 (không `DTSTART`), tối đa 730 lần.

**Task**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET | `/tasks?status=&parentId=&q=` | Danh sách; mỗi Task có `status` tính ra (`incomplete`/`overdue`/`completed`) và `subtaskProgress` |
| POST | `/tasks` | Tạo (`title`, `dueDate?`, `dueTime?`, `important`, `urgent`, `note`, `color?`, `parentId?`) |
| PATCH | `/tasks/{id}` | Sửa; `done: true/false` để hoàn thành hoặc bỏ hoàn thành |
| DELETE | `/tasks/{id}` | Xóa mềm; Task cha kéo theo con (client xác nhận trước) |
| POST | `/tasks/{id}/subtasks` | Tạo Task con (chỉ một cấp) |

**Activity**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET, POST | `/activities` | Danh sách (`?from=&to=`); tạo `kind=point` hoặc `kind=range` |
| PATCH | `/activities/{id}` | Sửa, kể cả đổi kiểu |
| POST | `/activities/{id}/cancel` | Hủy; chỉ khi `in_progress`, nếu không `422` |
| DELETE | `/activities/{id}` | Xóa mềm |

`duration` do server tính, không nhận từ client.

**Thùng rác và đồng bộ**

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| GET | `/trash?type=event\|task\|activity` | Mục xóa mềm còn trong 90 ngày |
| POST | `/trash/{type}/{id}/restore` | Khôi phục (Task cha khôi phục các con cùng lúc xóa) |
| DELETE | `/trash/{type}/{id}` | Xóa vĩnh viễn |
| POST | `/sync` | Đồng bộ tăng dần theo lô; trả `{ status, done, remaining, lastSyncedAt }`, gọi lặp tới khi `remaining = 0` |
| GET | `/sync/status` | Trạng thái và lỗi gần nhất |
| GET | `/health` | `{ "status": "ok" }`, không cần phiên |

## 3. Kiểm tra ở server (trả `422`)

- `end ≥ start`, so theo mốc thời gian thực.
- Tối đa 5 nhắc mỗi Event; mỗi mốc 0–40320 phút; không trùng sau khi quy đổi.
- `recurrence` hợp lệ, tối đa 730 lần.
- Task một cấp, không tự làm cha.
- Hủy Activity chỉ khi `in_progress`.
- Event chỉ đọc (loại khác `default`, hoặc chuỗi lặp không khai triển được) → `403`.

## Tài liệu tham khảo

- R4 — Google Calendar — Synchronize resources efficiently
- R6 — Google Tasks — tasks.list
- R8 — RFC 9110 — HTTP Semantics

Đường dẫn đầy đủ: [Techstack — Tài liệu tham khảo](../04-architecture/Techstack.md#tài-liệu-tham-khảo).

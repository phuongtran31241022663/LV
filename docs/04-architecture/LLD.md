# Thiết kế chi tiết (LLD)

> **Cập nhật:** 18/12/2026 · **Liên quan:** [HLD](HLD.md) · [Kiến trúc](ARCHITECTURE.md)

**Mục lục**
<!-- toc -->
- [1. Quy ước](#1-quy-ước)
- [2. Module giao diện (`src/`)](#2-module-giao-diện-src)
- [3. Repository IndexedDB](#3-repository-indexeddb)
- [4. Thuật toán](#4-thuật-toán)
- [5. Xem lịch theo khoảng](#5-xem-lịch-theo-khoảng)
- [6. Chuỗi lặp](#6-chuỗi-lặp)
- [7. Nhắc nhở](#7-nhắc-nhở)
- [8. Thùng rác](#8-thùng-rác)
- [9. Đồng bộ Google](#9-đồng-bộ-google)
- [Tài liệu tham khảo](#tài-liệu-tham-khảo)
<!-- /toc -->

Module, cấu trúc dữ liệu, thuật toán. Ngữ cảnh: [ARCHITECTURE](ARCHITECTURE.md), [HLD](HLD.md). Quy tắc nghiệp vụ: [SRS §6](../02-requirements/SRS.md#6-quy-tắc-nghiệp-vụ). Việc chưa làm: [TODO.md](../01-project/TODO.md).

## 1. Quy ước

- Ngày là chuỗi `YYYY-MM-DD`; giờ trong ngày là **số phút từ 00:00** (0–1439); mốc tuyệt đối là mili-giây epoch.
- Ngày + phút luôn quy sang thời điểm theo giờ Việt Nam (`domain/date.ts`).

## 2. Module giao diện (`src/`)

| Module | Việc |
|---|---|
| `app/` | Layout, header, sidebar, drawer, provider, chọn view/ngày |
| `features/calendar/`, `features/event/` | Calendar, toolbar, grid, form và thao tác Event |
| `features/task/` | Danh sách, ma trận Eisenhower và form Task |
| `features/activity/`, `features/countdown/` | Hoạt động và đếm ngược |
| `features/trash/`, `features/settings/` | Thùng rác, PIN, theme và dữ liệu |
| `data/` | `Repository`, IndexedDB adapter và migration |
| `domain/` | Ngày, Task, chuỗi lặp, nhắc, đếm ngược, chia làn |

## 3. Repository IndexedDB

Giao diện chỉ gọi interface `Repository`.

| Nhóm dữ liệu | Khoản trách nhiệm |
|---|---|
| `load/save` | Nạp và ghi snapshot hoặc entity |
| `migration` | Nâng version; không xóa dữ liệu không đọc được |
| `trash` | Gắn `deletedAt`, khôi phục, dọn sau 90 ngày |
| `export/import` | Sao lưu và nhập JSON |
| `google` | Adapter giữ access token trong bộ nhớ; Repository chỉ lưu metadata, sync token và trạng thái thay đổi chờ đẩy |

Kho dữ liệu lưu theo version; thay cấu trúc thì tăng version và chạy migration.

## 4. Thuật toán

**Hạn Task (`taskDeadline`).** Không có ngày → không hạn. Chỉ có ngày → mốc là **00:00 ngày kế tiếp**. Có giờ → đúng ngày + giờ đó.

**Trạng thái Task (`getTaskStatus`).** Hoàn thành → `completed`. Chỉ ngày: quá hạn khi `bây giờ ≥ 00:00 ngày kế tiếp`. Có giờ: quá hạn khi `bây giờ > hạn` (đúng giây hạn chưa quá hạn). Còn lại → `incomplete`.

**Ma trận Eisenhower.** Quan trọng + khẩn → q1; quan trọng → q2; khẩn → q3; còn lại → q4. Tiến độ Task cha = số con xong ÷ tổng con, làm tròn.

**Đếm ngược (`buildCountdown`).** Lấy Task cha chưa xong có hạn và Event có giờ bắt đầu chưa tới; Event cả ngày dùng 00:00 ngày diễn ra. Sắp theo mốc gần nhất. `useNow(1000)` render lại mỗi giây.

**Chia làn sự kiện chồng nhau (`layoutOverlappingIntervals`).** Sắp theo bắt đầu rồi kết thúc; mỗi sự kiện vào làn đầu tiên đang rảnh; hai khoảng chỉ chạm đầu mút không chồng nhau; số làn tính riêng cho từng nhóm chồng nhau liên thông.

## 5. Xem lịch theo khoảng

Repository lọc Event theo khoảng xem nới ±1 ngày. Domain xử lý ba nguồn dữ liệu độc lập:

1. Event không lặp: giao nhau với khoảng xem.
2. Chuỗi lặp: bắt đầu trước khoảng xem và tiếp tục hoặc sau đầu khoảng xem.
3. Ngoại lệ: khớp theo khóa lần xuất hiện gốc.

Sau đó áp ngoại lệ theo `occurrenceKey`, bỏ lần `cancelled`, quy giờ VN và lọc đúng khoảng.

## 6. Chuỗi lặp

**Biểu diễn.** Lưu nguyên dòng `RRULE`/`RDATE`/`EXDATE`. Tối đa 730 lần; chuỗi không giới hạn vẫn bị giới hạn 730 lần trong kho.

**Khai triển.** Sinh các lần theo `RRULE`, cộng `RDATE`, trừ `EXDATE`, dừng khi quá cuối khoảng xem hoặc đủ 730 lần. Chuỗi không khai triển được thì hiện thông báo và không làm hỏng lịch.

**Sửa theo phạm vi.**

| Phạm vi | Cách làm |
|---|---|
| Chỉ lần này | Tạo/cập nhật `EventException`; xóa lần đó = `cancelled = true` |
| Lần này và các lần sau | Đặt `UNTIL` cho chuỗi cũ, tạo chuỗi mới bắt đầu từ lần được chọn |
| Toàn bộ | Sửa dòng chủ |

## 7. Nhắc nhở

Event có tối đa 5 mốc, mỗi mốc 0–40320 phút trước giờ bắt đầu; mặc định 10 phút, Event cả ngày 09:00. LichViet chỉ lưu quy tắc nhắc; thông báo thật do Google Calendar trên điện thoại. Task chỉ có ngày nhắc lúc 09:00 ngày đến hạn, nhắc Task chỉ hiện trong app. Hosting không có tiến trình nền nên không đảm bảo nhắc khi app đóng.

## 8. Thùng rác

Xóa = gắn `deletedAt` bằng epoch millisecond. Khi app mở, Repository xóa vĩnh viễn bản ghi hơn 90 ngày. Xóa Task cha gắn cùng `deletedAt` cho toàn bộ con; khôi phục cha khôi phục con.

Khôi phục Calendar khôi phục cùng Event bị xóa trong cùng thao tác. Bản ghi hết hạn 90 ngày hoặc được người dùng chọn xóa vĩnh viễn sẽ bị xóa khỏi IndexedDB; G12 mới thêm điều kiện đồng bộ Google trước khi xóa bản ghi đã liên kết.

## 9. Đồng bộ Google

Chạy trong trình duyệt khi người dùng mở app hoặc bấm "Đồng bộ ngay". G12 dùng Google Identity Services Token model; không có backend callback, refresh token hay redirect URI. Access token chỉ ở bộ nhớ phiên. Hai chiều; xung đột tạm giải bằng last-write-wins theo `updatedAt`. Lần đầu: 30 ngày trước → 365 ngày sau hôm nay. Chu kỳ tự động hiện mặc định 15 phút khi còn token.

### Event — đẩy lên Google
- Dùng `PATCH`, không dùng `PUT`, để không xóa trường Google có mà LichViet không có.
- Gửi `start.timeZone` (và `end.timeZone` nếu có). Event cả ngày dùng `start.date`/`end.date`: `end.date = ngày cuối + 1`.
- Nhắc: `reminders.useDefault = false` + `overrides[{method, minutes}]`.
- Gửi `If-Match` bằng etag Google nếu tài nguyên hỗ trợ; `412` → kéo bản Google, so sánh, thử lại.
- Giữ nguyên mọi dòng `recurrence` Google gửi (kể cả quy tắc LichViet không hiểu).
- Event chỉ đọc: `eventType` khác `default`, hoặc chuỗi lặp không khai triển được.
- Kiểm `end ≥ start` bằng mốc thời gian thực, không so giờ trên tường khác múi giờ.

### Event — kéo từ Google
- Dùng `syncToken`; `410` → xóa token, đồng bộ lại toàn bộ.
- Lần xuất hiện của chuỗi (có `recurringEventId` + `originalStartTime`) → ghi vào `event_overrides`; lần `cancelled` → override `cancelled`.
- Event gốc `cancelled` chỉ có `id` (tombstone): tìm theo `google_event_id` rồi đánh dấu xóa, không tạo Event mới.
- Ngày cuối Event cả ngày = `end.date − 1`.

### Task — Google Tasks
- Kéo: `tasks.list?updatedMin=<cột mốc>&showDeleted=true&showHidden=true`; đọc hết các trang; chỉ cập nhật cột mốc sau khi xử lý xong.
- Hạn gửi dạng ngày Google; giờ hạn là thông tin riêng của LichViet, không đẩy sang Google. Nếu Google không gửi giờ hạn, luôn giữ giờ hạn hiện có ở LichViet.
- `parent` chỉ đọc: tạo Task con dùng tham số `parent` khi insert, đổi cha dùng `move`.
- Trạng thái: `incomplete ↔ needsAction`; `overdue` và `completed` ở LichViet đều đẩy thành `completed` trên Google; trạng thái `completed` từ Google nhập về là hoàn thành.
- Đẩy dùng `If-Match`; `412` → kéo bản Google rồi quyết định.

### Toàn vẹn Task
Task con chỉ có một cấp. Xóa mềm cha đồng bộ `deletedAt` cho con; khôi phục cha khôi phục con. Hoàn thành ghi `completedAt`; bỏ hoàn thành xóa giá trị đó.

### Ngắt liên kết
Ngắt liên kết có xác nhận. Xóa Calendar, Event và Task đã gắn với tài khoản đó khỏi kho cục bộ, giữ Task chỉ tồn tại ở LichViet, và không xóa dữ liệu trên Google. Quy tắc ánh xạ Task quá hạn sang hoàn thành trên Google được chủ dự án chốt ngày 18/12/2026.

### Kiểm tra khác
Tối đa 5 nhắc mỗi Event · hủy Activity chỉ khi đang `in_progress` · kết thúc Activity không trước bắt đầu · PIN không tự thay đổi dữ liệu.

## Tài liệu tham khảo

- R3 — Google Calendar — Events & Calendars
- R4 — Google Calendar — Synchronize resources efficiently
- R5 — Google Tasks — Overview
- R6 — Google Tasks — tasks.list
- R7 — RFC 5545 — iCalendar
- R8 — RFC 9110 — HTTP Semantics

Đường dẫn đầy đủ: [Techstack — Tài liệu tham khảo](Techstack.md#tài-liệu-tham-khảo).

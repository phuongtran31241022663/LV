# Schema

> **Cập nhật:** 18/12/2026 · **Liên quan:** [schema.sql](schema.sql) · [Thiết kế CSDL](Database-Design.md)

> **Trạng thái:** Hướng dẫn schema MySQL/PHP lịch sử, không dùng cho bản v1 local-first. Schema thực tế v1 nằm trong `src/data/IndexedDbRepository.ts`.

Script đầy đủ và chạy được: [schema.sql](schema.sql). File này không chép lại SQL, chỉ nói cách dùng.

## Cách chạy

```bash
mysql -u <user> -p <database> < docs/05-data/schema.sql
```

Cần MySQL ≥ 8.0.16 hoặc MariaDB ≥ 10.2 để `CHECK` có hiệu lực. Script đặt `time_zone = '+07:00'`.

## Nội dung

- 10 bảng, 2 view, 9 khóa ngoại. Danh sách và vai trò: [Database-Design](Database-Design.md). Ý nghĩa từng cột: [Data-Dictionary](Data-Dictionary.md).
- Phần đầu mỗi mục trong `schema.sql` có chú thích giải thích quy tắc.

## Việc PHP phải làm (DB không ép được)

- Tối đa 5 nhắc mỗi Event; mốc nhắc không trùng sau khi quy đổi phút.
- Task chỉ một cấp; Task không tự làm cha; xóa/khôi phục cha kéo theo con.
- Kiểm `end ≥ start` của Event theo mốc thời gian thực.
- Hủy Activity chỉ khi đang `in_progress`.
- Cập nhật `recur_until` khi đổi `recurrence`.
- Dọn Thùng rác quá 90 ngày khi người dùng dùng app (không có cron).

## Lưu ý

Một số chú thích trong `schema.sql` nhắc "cron PHP"; hosting dự kiến không có cron nên việc đó chạy theo cách ở trên. Các điểm schema cần xem lại nằm ở [TODO.md](../01-project/TODO.md).

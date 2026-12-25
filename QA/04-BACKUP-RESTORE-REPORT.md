# Backup & Restore Report

> **Cập nhật:** 21/12/2026 · **Phase:** 04 · **Chế độ:** AUDIT

## Kết quả kiểm tra

| Case | Cách chạy | Kết quả |
|---|---|---|
| JSON sai cú pháp | `parseSnapshot("not json")` | PASS — báo JSON không hợp lệ |
| Version không hỗ trợ | version 99 | PASS — từ chối |
| Backup v1 rỗng | parse đủ arrays rỗng | PASS |
| Export → Import round-trip | fake Repository, Calendar `c1`, `exportSnapshot` rồi `importSnapshot` sang repo mới | PASS — record deep-equal |
| Backup không chứa PIN | Settings nguồn có `pinSalt`/`pinHash` | PASS — output đặt cả hai thành `null` |
| Import giữ PIN hiện tại | destination có PIN khác, import settings đã redacted | PASS — destination PIN không đổi |
| Backup cũ ghi đè bản mới | local `updatedAt=200`, import `updatedAt=100` cùng id | FAIL — QA-010 |
| Missing entity fields / invalid values | `parseSnapshot` validators | PASS cho các case có test hiện hữu; chưa bao phủ mọi field |
| File lớn hơn 5 MB | UI guard trong `App.tsx:244-248` | NOT TESTED runtime/browser; static guard đã đọc |
| Import fail giữa chừng | injected Repository failure | NOT TESTED cho backup; sync apply có repro QA-011 |
| Tombstone khi restore/import | backup không chứa tombstone riêng | NOT TESTED/decision cần thống nhất với Drive sync |

## Bằng chứng lệnh

`npm test` chạy sau khi thêm các case: **16 test files passed; 81 passed; 6 expected fail; exit code 0**. `npx tsc -b`: **PASS**. Expected-fail gồm QA-010 do import hiện tại ghi `put` vô điều kiện; không được xem là suite fail giả.

## Phân tích contract

`src/data/backup.ts:96` mô tả import là “theo kiểu hợp nhất”, nhưng `importSnapshot` lặp từng entity và gọi `repository.put` mà không so `updatedAt`, không xét tombstone. Settings là ngoại lệ đúng: code đọc settings hiện tại rồi giữ `pinSalt`, `pinHash`, nhưng các business records không có bước so sánh.

Export đã loại PIN ra khỏi tệp; Google account store cũng không được export. Điều này đạt mục tiêu bí mật của backup, nhưng không tự chứng minh file backup không chứa dữ liệu nhạy cảm khác hoặc người dùng hiểu file JSON là plaintext.

## Khuyến nghị

- Sửa QA-010 bằng merge policy rõ ràng: bản mới hơn thắng, timestamp bằng nhau xử lý delete/tombstone; sau đó đổi `it.fails` thành test thường.
- Chốt backup có mang tombstone hay chỉ là snapshot khôi phục thủ công; không để import làm sống lại record đã purge nếu policy không cho phép.
- Viết test giới hạn 5 MB và fault injection cho import khi có transaction/bulk repository capability.

## Trạng thái

- Round-trip/redaction/PIN preservation: **PASS**.
- Conflict safety: **FAIL — QA-010**.
- Browser file picker/5 MB/runtime quota: **NOT TESTED**.

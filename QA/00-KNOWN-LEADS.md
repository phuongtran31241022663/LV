# Nghi vấn đã biết khi cài bộ QA

> **Cập nhật:** 21/12/2026 · **Liên quan:** [PROTOCOL](PROTOCOL.md) · [Issue Tracker](04-ISSUE-TRACKER.md)

Đây là các điểm nghi vấn thu được khi đọc code lúc cài bộ QA. **Chúng là giả thuyết đầu vào cho các vai trò, không phải finding.**
Vai trò phụ trách phải tự xác minh (đọc lại code, viết test) rồi đưa vào Issue Tracker với ID `QA-NNN`, hoặc loại bỏ kèm lý do (`Rejected`).
Cột "Mức xác minh" cho biết đã làm tới đâu; chưa có gì ở đây được coi là đã sửa.

| ID | Vai trò xác minh | Nghi vấn | Vị trí | Mức xác minh | Severity đề xuất |
|---|---|---|---|---|---|
| L-01 | 04, 05 | Sự kiện lặp **không có ngày kết thúc** chỉ được khai triển tối đa 730 lần xuất hiện đầu tiên (và chỉ quét 6 năm). Chuỗi hằng ngày bắt đầu 01/01/2024 **biến mất hoàn toàn** từ cuối 2025; không có cảnh báo. Có thể là hệ quả của quy tắc "tối đa 730 lần" (`validation.ts:50`, áp cho `COUNT`) bị áp nhầm cho cả hiển thị. Cần chủ dự án xác nhận ý định. | `src/lib/rrule.ts:305`, `:327` | **Đã tái hiện** bằng chạy thật: tháng 12/2026 ra 0 lần (kỳ vọng 31). Test: `src/lib/rrule.regression.test.ts` (`it.fails`) | High |
| L-02 | 04 | `COUNT` kết hợp `EXDATE`: ngày bị loại **không** tính vào `COUNT` nên chuỗi dài hơn RFC 5545. Ví dụ `COUNT=3` + `EXDATE` ngày thứ 2 → hiện 3 lần, RFC cho 2. Lệch với Google Calendar khi đồng bộ. | `src/lib/rrule.ts:305-311` | Đã chạy thật (ra 3, RFC kỳ vọng 2). Chưa có test lưu lại; cần xác nhận kỳ vọng nghiệp vụ | Medium |
| L-03 | 04 | Import backup ghi đè bằng `repository.put` vô điều kiện: **không so `updatedAt`**, không xét tombstone. Nhập bản sao cũ có thể ghi đè chỉnh sửa mới hơn trên máy, và làm sống lại bản ghi đã xóa vĩnh viễn trong khi tombstone vẫn còn. Mô tả UI là "hợp nhất". | `src/data/backup.ts:97-126` | Chỉ đọc code, chưa chạy | High |
| L-04 | 04 | `applyMergedSnapshot` ghi tuần tự từng bản ghi, **không dùng một transaction**; crash/đóng tab giữa chừng để lại trạng thái nửa vời (tombstone đã ghi, payload chưa). Mỗi lần sync còn ghi `deleteTombstone` cho mọi bản ghi sống. | `src/data/driveSync.ts:224-268` | Chỉ đọc code | Medium |
| L-05 | 04 | `syncDrive`: nếu lần thử đầu lỗi tạm thời rồi lần sau thành công nhưng Drive **chưa có file**, biến `lastError` vẫn còn nên hàm ném lỗi dù lần cuối thành công. | `src/data/driveSync.ts:284-302` | Chỉ đọc code | Low |
| L-06 | 04, 07 | Hai thiết bị cùng tạo file `lichviet-sync-v1.json` lần đầu có thể sinh **file trùng**; `findAppDataFile` chỉ lấy file mới nhất, file cũ không bao giờ được hợp nhất hay dọn, nên dữ liệu thiết bị kia có thể bị bỏ qua. Upload (`createFile`/`updateFile`) cũng không có retry/backoff như `googleFetchText`. | `src/data/driveAdapter.ts:25-44`, `:96-158` | Chỉ đọc code | Medium |
| L-07 | 04 | `mergeSnapshots` truyền **cùng một** tombstone làm `localTombstone` và `remoteTombstone`; ngoài ra tìm bản ghi bằng `.find` trong vòng lặp (O(n²)). Cần xem có sai kết quả merge không và chậm bao nhiêu với vài nghìn bản ghi. | `src/domain/merge.ts:147-165` | Chỉ đọc code | Low (đúng/sai), cần đo hiệu năng |
| L-08 | 06 | PIN là khóa giao diện, **không mã hóa dữ liệu** IndexedDB. Bộ đếm sai PIN nằm ở `localStorage` nên xóa dữ liệu trang là reset được; PIN chỉ gồm chữ số nên băm PBKDF2 (120.000 vòng, SHA-256) vẫn dò được ngoại tuyến nếu kẻ tấn công đọc được IndexedDB. Cần xem `SECURITY.md` đã nói rõ giới hạn này chưa. | `src/lib/pinLockout.ts`, `src/components/LoginGate.tsx:10`, `:135` | Chỉ đọc code | Medium (tùy mô hình đe dọa) |
| L-09 | 05, 08 | `date.ts`/`rrule.ts` dùng giờ **địa phương của máy**, trong khi hạn Task/Event (`countdown.ts`) cố định `UTC+7`. Người dùng ở múi giờ khác (hoặc máy đổi múi giờ) có thể thấy ngày lệch. 78 test hiện chạy đạt ở cả hai TZ nhưng có thể chưa phủ trường hợp này. | `src/lib/date.ts`, `src/lib/rrule.ts:39`, `src/lib/countdown.ts:5` | Chỉ đọc code | Medium |
| L-10 | 01, 02 | **Tài liệu lệch thực tế**: `MEMORY.md` ghi `npm run build` đạt (mục "Lượt kiểm tra cuối phiên 21/12/2026") trong khi build đỏ ở bản zip; `docs/07-testing/Test-Report.md` chưa có lần chạy 21/12; `Test-Plan.md` còn mục PHP/MySQL/InfinityFree. | `MEMORY.md`, `docs/07-testing/*` | Đã chạy build/test thật để đối chiếu | Low |
| L-11 | 03, 09 | Hạ tầng chất lượng thiếu: bản zip không có `package-lock.json`, không CI, không lint script (`oxfmt` có trong devDependencies nhưng chưa nối), không coverage, không Testing Library/`fake-indexeddb`. (Bộ QA này đã thêm lock file, CI và `typecheck`.) | `package.json` | Đã kiểm tra | Medium |

## Đã xử lý khi cài bộ QA (để các vai trò không phát hiện lại như lỗi mới)

- `npm run build`/`tsc -b` đỏ do 7 lỗi kiểu trong `src/data/driveSync.test.ts` (kiểu của hàm seed và `delete` trên thuộc tính bắt buộc). Đã sửa **chỉ trong file test**, không đổi hành vi. Phase 03/09 vẫn có thể đánh giá việc `tsconfig` gộp cả file test vào build.
- Thêm `package-lock.json`, `.github/workflows/ci.yml`, script `typecheck`, `test:tz`, `test:qa`, `qa:*`.

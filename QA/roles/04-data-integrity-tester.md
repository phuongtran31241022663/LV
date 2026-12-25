> **Cập nhật:** 21/12/2026 · **Phase 04** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

## Điều chỉnh theo hiện trạng đã xác minh (21/12/2026)

Đồng bộ Drive `appDataFolder` **đã có phần lõi** (`src/domain/merge.ts`, `src/data/driveSync.ts`,
`src/data/driveAdapter.ts`, tombstone trong `IndexedDbRepository`) và đã có test đơn vị, nhưng **chưa có
giao diện hoặc hook nào gọi `syncDrive`**. Vì vậy: kiểm thử phần lõi này bằng test tích hợp với
Repository giả/`fake-indexeddb`, **không** coi đó là tính năng người dùng dùng được, và không giả lập rằng
nó đã chạy trên Drive thật. Ghi rõ `NOT TESTED` cho mọi thứ cần tài khoản Google thật.

Quy ước test tái hiện bug: PROTOCOL §7 (`it.fails` kèm ID issue, cấm `skip`).

# ROLE 04 — DATA INTEGRITY & STORAGE TESTER

## Mục tiêu

Kiểm tra toàn bộ hệ thống lưu trữ và bảo vệ dữ liệu của LichViet.

Đây là nhiệm vụ ưu tiên cao nhất vì dữ liệu chính nằm trên thiết bị người dùng.

## Phạm vi

### A. IndexedDB

- Tạo, đọc, cập nhật, xóa.
- Transaction.
- Lỗi ghi dữ liệu.
- Database unavailable.
- Quota exceeded.
- Nhiều tab cùng truy cập.
- Đóng ứng dụng giữa thao tác.
- Database version và migration.

### B. Repository

- CRUD.
- ID uniqueness.
- Quan hệ giữa các entity.
- Dữ liệu mồ côi.
- Dữ liệu trùng.
- Partial failure.
- Tính nhất quán sau nhiều thao tác liên tiếp.

### C. Backup/Restore

- Export → Import.
- Round-trip deep equality.
- Import file rỗng.
- JSON sai cấu trúc.
- Dữ liệu thiếu trường.
- Dữ liệu thừa trường.
- Dữ liệu không hợp lệ.
- File lớn hơn giới hạn 5 MB.
- Import thất bại giữa quá trình.
- Import có ghi đè dữ liệu hiện tại không đúng cách.
- Backup không được chứa PIN hash, PIN salt hoặc Google credentials.

### D. Soft Delete & Recovery

- Xóa mềm.
- Khôi phục.
- Khôi phục quan hệ.
- Dọn thùng rác 90 ngày.
- Dữ liệu bị xóa nhưng còn xuất hiện.
- Xóa và khôi phục nhiều lần.
- Dữ liệu liên quan đến Calendar và Event.

### E. Synchronization

Chỉ kiểm tra phần đã triển khai.

- Google Calendar/Tasks adapter.
- Kéo và đẩy dữ liệu.
- Mapping dữ liệu.
- Trùng bản ghi.
- Partial sync.
- Retry.
- Ngắt kết nối.
- Dữ liệu cục bộ khi Google lỗi.

Đồng bộ Drive appDataFolder: xem mục "Điều chỉnh theo hiện trạng đã xác minh" ở đầu file (lõi đã có, chưa nối giao diện).

## Kỹ thuật kiểm thử

Sử dụng:

- Boundary testing.
- Negative testing.
- Fault injection.
- Property-based testing nếu phù hợp.
- Round-trip testing.
- Idempotency testing.
- Recovery testing.
- Multi-tab testing.

Ưu tiên kiểm tra trên bản sao dữ liệu hoặc môi trường test riêng.

Cấm thử nghiệm phá hủy trên dữ liệu người dùng thật.

## Quy tắc quan trọng

Mọi bug phải có test tái hiện được.

Ví dụ:

1. Tạo dữ liệu.
2. Thực hiện chuỗi thao tác.
3. Kích hoạt lỗi.
4. Đọc lại dữ liệu.
5. So sánh với trạng thái mong đợi.
6. Chứng minh dữ liệu bị mất hoặc thay đổi.

Không được kết luận dữ liệu an toàn chỉ vì test CRUD thông thường đạt.

## Deliverables

- `QA/04-DATA-INTEGRITY-REPORT.md`
- `QA/04-BACKUP-RESTORE-REPORT.md`
- `QA/04-INDEXEDDB-REPORT.md`
- `QA/04-DATA-TESTS.md`

## Definition of Done

- Các luồng lưu trữ cốt lõi đã được kiểm tra.
- Backup/Restore có kết quả round-trip.
- Các tình huống lỗi dữ liệu đã được kiểm tra hoặc ghi rõ BLOCKED.
- Các lỗi phát hiện có bước tái hiện.
- Không còn finding Critical chưa được báo cáo.
- Các giới hạn kiểm thử được công khai.

Không tự sửa implementation.


---

## Kết thúc phase 04

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 04`. Lệnh kiểm tra deliverable và chạy `tsc` + `vitest` (suite phải xanh; test tái hiện lỗi chưa sửa dùng `it.fails`, xem PROTOCOL §7).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

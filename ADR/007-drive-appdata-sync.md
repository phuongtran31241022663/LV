# 7. Đồng bộ nhiều thiết bị qua Google Drive appDataFolder

> **Cập nhật:** 21/12/2026 · **Trạng thái:** Đã triển khai phần tombstone, merge và Drive adapter foundation (G14). Chi tiết UI, auto-sync và test tài khoản Google thật còn mở ở [TODO](../docs/01-project/TODO.md)

## Bối cảnh

Chủ dự án dùng ứng dụng trên Android và Windows, cần dữ liệu khớp giữa hai máy và cần chạy offline. Tương lai có thể mở cho người khác dùng. Google Calendar/Tasks chỉ chứa Sự kiện và Công việc; không chứa Hoạt động, Đếm ngược, Cài đặt hay cờ Eisenhower. Ràng buộc "không server riêng, không cron" vẫn giữ ([ADR 003](003-no-backend-v1.md)).

## Quyết định

- Đồng bộ toàn bộ dữ liệu nghiệp vụ qua một tệp trong thư mục ẩn `appDataFolder` của Google Drive người dùng (quyền `drive.appdata`).
- Mỗi thiết bị giữ bản đầy đủ trong IndexedDB; Drive là điểm gặp nhau, không phải nguồn dữ liệu bắt buộc.
- Một vòng đồng bộ: tải tệp, gộp theo từng bản ghi, ghi kết quả vào máy, tải tệp đã gộp lên. Cùng `id` thì bản có `updatedAt` mới hơn thắng; trạng thái xóa mềm (`deletedAt`) cũng được đồng bộ.
- Tệp đồng bộ không chứa PIN (`pinHash`, `pinSalt`) và thông tin xác thực Google, giống tệp backup. Mỗi thiết bị giữ PIN riêng.
- Access token vẫn chỉ ở bộ nhớ theo [ADR 006](006-google-token-memory-only.md).
- Kích hoạt: khi mở app, sau khi sửa (gộp nhiều thay đổi), theo chu kỳ khi app mở và nút "Đồng bộ ngay". Khi app đóng hoàn toàn thì không đồng bộ.

## Lựa chọn triển khai Phase 12 (OD-01–OD-04)

- Drive sync là kênh độc lập với Google Calendar/Tasks. Hai coordinator có thể cùng tồn tại nhưng không dùng thao tác ngắt liên kết Google để xóa dữ liệu Drive.
- Chu kỳ an toàn trong v1 là 15 phút khi app đang mở, dùng token đã có trong bộ nhớ; auto-sync không tự mở hộp thoại OAuth. Nút thủ công mới có thể yêu cầu cấp quyền lại.
- Ứng dụng chỉ yêu cầu scope `drive.appdata`; trạng thái xét duyệt scope, OAuth production origin và tài khoản thật vẫn phải kiểm chứng riêng trước phát hành.
- Khi offline, không gọi Drive và giữ dữ liệu IndexedDB cục bộ; UI hiển thị lỗi/trạng thái để người dùng thử lại. Không dùng service worker/background task để đồng bộ khi app đã đóng.

## Quy tắc tombstone (đã chốt)

- Tombstone chỉ tạo khi payload bị xóa vật lý:
  - `purgeExpired` sau 90 ngày (record có `deletedAt < before`);
  - `permanentDelete` (dọn Thùng rác trước 90 ngày).
- Soft delete (`deletedAt !== null`, record vẫn còn trong IndexedDB) **không** tạo tombstone.
- Tombstone chỉ áp dụng cho 4 store business: `calendars`, `events`, `tasks`, `activities`. **Không** áp dụng `settings`, `googleAccounts`.
- `restore` trước khi payload bị dọn phải xóa tombstone tương ứng trong cùng transaction IndexedDB.
- `permanentDelete` và `purgeExpired` tạo tombstone + xóa payload trong cùng transaction IndexedDB.
- Migration v1 → v2 (DATABASE_VERSION 2) tạo store `tombstones` riêng, không bịa tombstone cho dữ liệu đã bị xóa trước migration.
- Tombstone **không tự động purge** trong v1. Máy tắt lâu (> 90 ngày) không làm record đã xóa sống lại vì tombstone giữ dấu vết xóa vô thời hạn.

## Quy tắc SyncSnapshot

- Định dạng snapshot có version riêng (`SYNC_SNAPSHOT_VERSION = 1`) cho Drive sync.
- Chỉ đưa dữ liệu nghiệp vụ cần đồng bộ.
- Không đưa PIN, token, Google account metadata hoặc Google linkage fields.
- Khi nhập snapshot vào máy, phải bảo toàn metadata Google cục bộ và PIN cục bộ.
- Không dùng trực tiếp `exportSnapshot` nếu chưa đáp ứng các quy tắc trên; tái sử dụng validator/helper nhưng không làm hỏng backup hiện tại.

## Quy tắc merge

- Merge theo từng store và id.
- `updatedAt` lớn hơn thắng.
- `updatedAt` bằng nhau thì tombstone/xóa thắng.
- Hỗ trợ tombstone không còn payload.
- Không merge từng field.
- Kết quả không giữ payload và tombstone đồng thời cho cùng id.

## Drive adapter

- Thêm scope `drive.appdata` vào Google Identity Services theo ADR 006. Token vẫn chỉ ở bộ nhớ.
- Dùng `googleFetch` hoặc helper tương thích, không thêm Google SDK nếu không cần.
- Dùng Drive API v3:
  - `files.list` với `spaces=appDataFolder`;
  - file name/schema marker cố định `lichviet-sync-v1.json`;
  - tải nội dung bằng `alt=media`;
  - tạo bằng multipart upload;
  - cập nhật bằng PATCH multipart upload.
- Không dùng Drive user-visible folder.
- Không trash file appDataFolder.
- Xử lý không có file, một file và duplicate file một cách deterministic; không âm thầm xóa duplicate. Duplicate: chọn `modifiedTime` mới nhất, báo `duplicateCount`.
- Với xung đột ghi đồng thời: không khẳng định If-Match/ETag làm CAS nguyên tử (chưa chứng minh Drive v3 hỗ trợ). Dùng tải lại, merge lại và retry có giới hạn (tối đa 3 lần). Không upload snapshot cũ khi remote đã đổi.

## Hệ quả và rủi ro

- Xung đột xử lý theo bản ghi, không gộp từng trường; sửa cùng một mục trên hai máy khi chưa đồng bộ thì bản sửa muộn hơn thắng.
- `updatedAt` lấy từ đồng hồ từng máy nên lệch giờ có thể chọn nhầm bản.
- Dọn Thùng rác sau 90 ngày có thể làm mục đã xóa sống lại trên máy tắt lâu; quy tắc tombstone vô thời hạn đã giảm thiểu.
- Sửa chuỗi lặp theo phạm vi "lần này / từ đây về sau" đụng nhiều bản ghi liên quan; cần test hai máy.
- Dữ liệu nằm trong Drive của người dùng nên Google có thể đọc; ứng dụng không mã hóa thêm.
- Quyền `drive.appdata` có cần Google xét duyệt hay không chưa xác minh; xem TODO.
- Thay thế hệ quả "không có dữ liệu nhiều thiết bị" của ADR 003. Số phận đồng bộ Google Calendar/Tasks (G12) khi đã có đồng bộ Drive đang chờ quyết định ở TODO.
- Drive concurrency không phải CAS nguyên tử. Hai thiết bị ghi cùng lúc có thể mất thay đổi của một thiết bị. Khuyến nghị tránh sửa cùng lúc.
- Migration v1 → v2 không tạo tombstone cho dữ liệu đã bị xóa trước migration. Nếu máy khác có bản sao cũ của record này, record sẽ tái tạo sau khi sync. Giới hạn này được chấp nhận vì không có cách biết record nào đã bị purge trước migration.

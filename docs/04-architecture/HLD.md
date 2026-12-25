# Thiết kế mức cao (HLD)

> **Cập nhật:** 18/12/2026 · **Liên quan:** [Kiến trúc](ARCHITECTURE.md) · [LLD](LLD.md)

Các hệ thống con và luồng dữ liệu của bản làm lại local-first. Nền tảng: [ARCHITECTURE](ARCHITECTURE.md). Chi tiết thuật toán: [LLD](LLD.md).

## 1. Hệ thống con

| Hệ thống con | Việc | Công nghệ |
|---|---|---|
| Giao diện SPA | Calendar/Event, Task, Activity, Countdown, Thùng rác, Cài đặt | React 19, Vite, TypeScript |
| Domain | Trạng thái Task, đếm ngược, khai triển lặp, chia làn, nhắc | TypeScript thuần |
| Repository | Nạp/lưu dữ liệu, migration, export/import | IndexedDB |
| Tích hợp Google | Token OAuth trong trình duyệt, kéo/đẩy Calendar/Event/Task, xung đột | Google Identity Services Token model, Google APIs |

Không có REST API PHP hoặc CSDL MySQL trong kiến trúc đích.

## 2. Phân công xử lý

| Việc | Nơi làm |
|---|---|
| Trạng thái Task theo hạn | `domain/`, tính lại theo giờ VN mỗi lần đọc hoặc cập nhật |
| Đếm ngược mỗi giây | Giao diện dùng một đồng hồ chung |
| Khai triển chuỗi lặp theo khoảng xem | `domain/`, chỉ sinh lần trong khoảng đang xem |
| Kiểm quy tắc nghiệp vụ | `domain/` gợi ý sớm và Repository kiểm trước khi lưu |
| Dọn Thùng rác 90 ngày | Repository chạy khi app mở |
| Đồng bộ Google | Adapter Google, gọi API trực tiếp bằng Google Identity Services Token model |

## 3. Luồng chính

**Xem lịch:** giao diện yêu cầu khoảng xem → Repository trả entity/ngoại lệ → domain khai triển chuỗi và chia làn → giao diện vẽ.

**Tạo/sửa:** giao diện kiểm form → gọi Repository → Repository kiểm nghiệp vụ và ghi IndexedDB → đánh dấu thay đổi chờ đồng bộ.

**Đồng bộ:** khi mở app hoặc bấm "Đồng bộ ngay" → OAuth xác nhận phiên còn hiệu lực → adapter kéo/push Calendar, Event và Task → domain hoặc bộ hợp nhất giải xung đột → Repository lưu kết quả.

**Thùng rác:** Repository đánh dấu `deletedAt` và giữ 90 ngày → khôi phục bằng thao tác ngược → dọn vĩnh viễn khi hết hạn.

## 4. Triển khai

`npm run build` tạo thư mục tĩnh. GitHub Pages phục vụ SPA; không có server runtime, bí mật server, cron hoặc webhook.

G12 dùng Google Identity Services Token model cho ứng dụng tĩnh. Không có redirect URI/backend callback; chỉ cấu hình Authorized JavaScript origins. Client ID đi qua `VITE_GOOGLE_CLIENT_ID`, không có client secret.

## 5. Bảo mật

- PIN cục bộ khóa truy cập giao diện; không thay thế mã hóa thiết bị.
- Không lưu mật khẩu Google hoặc khóa bí mật trong mã nguồn.
- Không ghi token, nội dung lịch hoặc dữ liệu cá nhân ra console/log.
- Không lưu access token hoặc refresh token trong storage cục bộ; chỉ giữ access token trong bộ nhớ phiên và yêu cầu cấp quyền lại khi cần. Metadata/cursor đồng bộ không phải bí mật có thể lưu trong Repository.
- Thao tác export/import phải được người dùng chủ động xác nhận.

## 6. Khi có lỗi

- IndexedDB bị chặn hoặc đầy: không ghi đè dữ liệu; báo lỗi và giữ dữ liệu form đang sửa.
- Google không phản hồi: giữ thay đổi cục bộ và trạng thái chờ đồng bộ.
- Token hết hạn hoặc bị thu hồi: yêu cầu liên kết lại; không xóa dữ liệu cục bộ.
- Đồng bộ gặp `410` hoặc trạng thái thay đổi: đồng bộ lại hoặc kéo dữ liệu mới rồi hợp nhất.

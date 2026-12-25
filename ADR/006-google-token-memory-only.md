# 6. Không lưu Google access token trong kho lâu dài

> **Cập nhật:** 18/12/2026 · **Trạng thái:** Đã chấp nhận trước G12

## Bối cảnh

IndexedDB, localStorage và tệp backup đều có thể bị đọc bởi mã độc cùng origin hoặc công cụ DevTools. PIN của LichViet chỉ khóa giao diện, không phải vùng bảo mật phần cứng.

## Quyết định

- `GoogleAccountEntity` chỉ lưu metadata tài khoản (`email`, tên, provider id và thời điểm cấp quyền gần nhất).
- Access token và refresh token không được lưu trong IndexedDB, localStorage, sessionStorage hoặc JSON backup.
- G12 giữ access token trong bộ nhớ JavaScript trong phiên đang mở; xóa khi khóa app, đăng xuất, hết hạn hoặc đóng trang.
- G12 dùng Google Identity Services Token model vì v1 là app tĩnh không có backend. Khi mở lại app hoặc token hết hạn, yêu cầu cấp quyền lại; không dùng refresh token hay callback backend.
- Sync cursor, etag và mốc `updatedMin` không phải bí mật và có thể lưu trong Repository cùng bản ghi liên kết.

## Hệ quả

- Người dùng có thể phải cấp quyền lại sau khi tải lại trang.
- Tự đồng bộ định kỳ chỉ chạy khi app đang mở và phiên OAuth còn access token trong bộ nhớ.
- Không có background sync hoặc refresh token lâu dài trước khi có quyết định bảo mật mới được chấp thuận.

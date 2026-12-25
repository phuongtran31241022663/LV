# 5. Đưa Google sync vào v1

> **Cập nhật:** 18/12/2026 · **Trạng thái:** Đã chấp nhận

## Bối cảnh

Người dùng muốn đồng bộ Calendar/Event và Task với Google trong bản làm lại.

## Quyết định

Đưa Google sync vào v1, dùng Google Identity Services Token model, Calendar API và Tasks API trực tiếp từ trình duyệt. Phương án Token model thay thế PKCE/backend vì v1 không có backend.

## Lý do

- Giữ Google làm kênh đồng bộ thay vì nguồn dữ liệu bắt buộc.
- Ứng dụng vẫn hoạt động cục bộ khi mạng hoặc Google không phản hồi.
- Hợp lý với kiến trúc host tĩnh.

## Hệ quả

- Cần cấu hình OAuth Client ID và Authorized JavaScript origin; không cần redirect URI trong Token model.
- Cần xử lý token, retry, đồng bộ tăng dần và xung đột.
- Xung đột ban đầu dùng last-write-wins theo `updatedAt`.

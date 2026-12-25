# 4. Dùng GitHub Pages làm host tĩnh

> **Cập nhật:** 18/12/2026 · **Trạng thái:** Đã chấp nhận

## Bối cảnh

Ứng dụng v1 chỉ cần tài nguyên tĩnh và HTTPS.

## Quyết định

Dùng GitHub Pages thay cho host có PHP hoặc cron.

## Lý do

- Phù hợp build React tĩnh.
- Không cần server runtime.
- Đơn giản hóa OAuth redirect.

## Hệ quả

- Cần cấu hình `base` và đường dẫn SPA.
- Không có webhook hoặc tác vụ nền.
- Redirect Google OAuth phải khớp tên miền GitHub Pages.

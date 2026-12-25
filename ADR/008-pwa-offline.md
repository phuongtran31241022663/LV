# 8. PWA cài được và chạy offline

> **Cập nhật:** 21/12/2026 · **Trạng thái:** Đã chấp nhận; phần PWA đã triển khai và kiểm offline tự động ngày 21/12/2026 (G14)

## Bối cảnh

Tài liệu từng ghi ứng dụng chạy offline sau khi tải, nhưng mã nguồn chưa có service worker hay manifest, nên tải lại trang khi mất mạng sẽ lỗi. `index.html` cũng còn gọi Google Fonts (Inter, Cormorant Garamond) trái quy ước chỉ dùng Be Vietnam Pro nạp từ gói npm.

## Quyết định

- Làm PWA bằng `vite-plugin-pwa` và Workbox, lưu sẵn (precache) toàn bộ tài nguyên build.
- Chỉ dùng font nạp từ gói `@fontsource`; bỏ liên kết Google Fonts khỏi `index.html`.
- Manifest dùng `start_url` và `scope` tương đối (`./`) để khớp `base: "./"` trên GitHub Pages; có icon 192, 512 và maskable, cùng favicon.
- Bản mới của ứng dụng không tự tải lại trang giữa lúc đang sửa; bản mới được dùng từ lần mở sau.
- Nền tảng mục tiêu: Chrome/Edge trên Windows và Chrome trên Android. iOS nằm ngoài phạm vi.

## Hệ quả

- Mở và dùng app khi mất mạng sau lần tải đầu; mọi thao tác ghi vào IndexedDB như bình thường.
- Nhắc việc vẫn chỉ hoạt động khi app đang mở. PWA không thể nhắc khi app đóng nếu không có server; câu hỏi này đang chờ chủ dự án ở TODO.
- Service worker chỉ đăng ký ở bản build, không đăng ký khi `npm run dev`; kiểm bằng `npm run build` rồi `npm run preview`.
- Đã kiểm bằng `npm run test:e2e` ngày 21/12/2026 với Chromium: sau lần tải đầu, tắt mạng rồi tải lại vẫn mở được màn PIN và vào app; test xác nhận service worker kiểm soát trang và `navigator.onLine` là `false`. Chưa thử cài thật trên Android/Windows hoặc các trình duyệt khác.

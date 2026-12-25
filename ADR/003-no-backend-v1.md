# 3. Không dùng backend hoặc CSDL server trong v1

> **Cập nhật:** 19/12/2026 · **Trạng thái:** Đã chấp nhận

## Bối cảnh

Bản cũ dựa PHP/MySQL và hosting InfinityFree. Bản làm lại chọn ứng dụng local-first với Google sync.

## Quyết định

Không dùng PHP, MySQL/MariaDB, REST server hoặc cron trong v1.

## Lý do

- Giảm chi phí vận hành và loại bỏ phụ thuộc hosting.
- Mọi dữ liệu cốt lõi nằm trên trình duyệt.
- Google sync dùng Token model và API trực tiếp ([ADR 005](005-google-sync-v1.md)).

## Hệ quả

- Không có tài khoản hoặc máy chủ để truy cập dữ liệu từ xa. Dữ liệu giữa các thiết bị khớp nhau qua Drive của người dùng, xem [ADR 007](007-drive-appdata-sync.md).
- PIN chỉ bảo vệ giao diện cục bộ.
- Đồng bộ chạy khi mở app hoặc người dùng yêu cầu.

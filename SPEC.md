# Đặc tả thực thi bản làm lại

> **Cập nhật:** 19/12/2026 · **Liên quan:** [PRD](docs/01-project/PRD.md) · [ROADMAP](docs/01-project/ROADMAP.md) · [TODO](docs/01-project/TODO.md)

Bản đặc tả ngắn để bắt đầu implementation. Chi tiết quy tắc là nguồn [SRS](docs/02-requirements/SRS.md); yêu cầu chức năng là nguồn [FR](docs/02-requirements/FR.md).

## Mục tiêu

Dựng lại LichViet như ứng dụng web local-first, một người dùng, bằng tiếng Việt, dùng được trên Android và Windows (PWA, chạy offline, dữ liệu khớp giữa các máy).

Trong v1 gồm Calendar/Event, Task, Activity, Countdown, Thùng rác, Cài đặt và Google sync.

## Định hướng kỹ thuật

- React 19 + Vite + TypeScript strict.
- IndexedDB qua interface `Repository`.
- Logic domain không phụ thuộc React.
- Google Identity Services Token model và Google APIs trực tiếp từ trình duyệt.
- PWA chạy offline ([ADR 008](ADR/008-pwa-offline.md)) và đồng bộ nhiều thiết bị qua Drive `appDataFolder` ([ADR 007](ADR/007-drive-appdata-sync.md)).
- GitHub Pages là host tĩnh.
- Không có PHP, MySQL/MariaDB, cron hoặc backend runtime.

## Trình tự triển khai

1. Hoàn thành G0 tài liệu và chốt OAuth/G12.
2. Tạo nền tảng G1 và vỏ app.
3. Triển khai từng giai đoạn G2–G14 theo [ROADMAP](docs/01-project/ROADMAP.md).
4. Chỉ làm câu hỏi chưa chốt sau khi chủ dự án trả lời.

## Tiêu chí giao hàng

- Build, test và lint phù hợp đều xanh.
- 320 px và 1024 px không vỡ bố cục.
- Sau lần tải đầu, mở lại và dùng được khi mất mạng.
- Task, Event, Activity và Thùng rác hoạt động theo quy tắc trong SRS.
- Dữ liệu migration không mất khi đổi phiên bản.
- Google sync đạt test P1 nếu G12 được triển khai.

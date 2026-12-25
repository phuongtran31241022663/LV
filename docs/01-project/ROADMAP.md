# Lộ trình

> **Cập nhật:** 24/12/2026 · **Liên quan:** [PRD](PRD.md) · [TODO](TODO.md)

Lộ trình xây lại LichViet từ đầu theo tài liệu `LichViet-Tai-lieu-xay-dung.md` (không nằm trong repo). Hệ thống làm lại chỉ gồm ứng dụng web, IndexedDB và đồng bộ Google được chốt trong v1; không tiếp tục dần bản PHP/MySQL cũ.

## Tổng quan

```mermaid
flowchart LR
  G0["G0 Quyết định"] --> G1["G1 Nền tảng"]
  G1 --> G2["G2 Lịch"]
  G2 --> G3["G3 Calendar và Event"]
  G3 --> G4["G4 Event lặp"]
  G4 --> G5["G5 Nhắc"]
  G5 --> G6["G6 Task"]
  G6 --> G7["G7 Ma trận và Lớp Task"]
  G7 --> G8["G8 Activity"]
  G8 --> G9["G9 Đếm ngược"]
  G9 --> G10["G10 Thùng rác và Cài đặt"]
  G10 --> G11["G11 Hoàn thiện"]
  G11 --> G12["G12 Google sync"]
  G12 --> G13["G13 Triển khai"]
  G13 --> G14["G14 PWA và nhiều thiết bị"]
```

## Quyết định G0 đã chốt

| Chủ đề | Quyết định |
|---|---|
| Sản phẩm | Web responsive; không tiếp tục backend PHP/MySQL |
| Dữ liệu | IndexedDB qua interface `Repository`; không dùng trực tiếp `localStorage` |
| Bảo vệ cục bộ | PIN cục bộ, mỗi thiết bị một PIN; không là tài khoản máy chủ |
| Đồng bộ | Google sync nằm trong v1. Đồng bộ nhiều thiết bị qua Drive `appDataFolder` ở G14 ([ADR 007](../../ADR/007-drive-appdata-sync.md)) |
| Nhắc | Chỉ trong app khi app đang mở |
| Thiết kế | Dùng `awesome-design-md`; Be Vietnam Pro; bo góc 8 px |
| Giờ làm việc | Không triển khai trong v1 |
| Thùng rác Calendar | Khôi phục cùng các Event đã xóa cùng lúc |
| Triển khai | GitHub Pages |
| Android và Windows | Dùng PWA cài từ Chrome/Edge ([ADR 008](../../ADR/008-pwa-offline.md)); bọc ứng dụng native chỉ xét khi chủ dự án quyết ở [TODO](TODO.md) |

## Giai đoạn

| Giai đoạn | Mục tiêu | Xong khi |
|---|---|---|
| G0 · Tài liệu | Chốt G0 và khóa phạm vi v1 | Câu hỏi còn mở đã được quyết; tài liệu và truy vết nhất quán |
| G1 · Nền tảng | Repo mới, React/Vite/TypeScript, token, vỏ app | Build và test xanh; màn hình chạy ở 320 và 1024 px |
| G2 · Lịch | Ngày, Tuần, Tháng, Năm, Lịch trình | FR-DSP-001 đến 009 đạt; dữ liệu mẫu hoạt động |
| G3 · Calendar/Event | Tạo, sửa, xóa, cả ngày, nhiều ngày, kéo-thả | FR-CAL và FR-EVT-001 đến 006, 012, 013 đạt |
| G4 · Event lặp | RRULE, ngoại lệ, ba phạm vi sửa/xóa | FR-EVT-007 đến 011 đạt; tối đa 730 lần |
| G5 · Nhắc | Tính mốc nhắc và hiển thị trong app | FR-REM đạt; kiểm tra chu kỳ mỗi phút |
| G6 · Task | Danh sách, trạng thái, hạn, Task con | FR-TSK-001 đến 006 đạt |
| G7 · Ưu tiên | Ma trận Eisenhower và Lớp Task | FR-TSK-007, 008 và FR-DSP-007 đạt |
| G8 · Activity | Thời điểm, khoảng thời gian, hủy, tiếp tục | FR-ACT đạt |
| G9 · Đếm ngược | Chip, mục Sidebar, chuông và tìm kiếm | FR-CDN và FR-UX đạt |
| G10 · Dữ liệu | Thùng rác, Cài đặt, PIN, xuất/nhập JSON | FR-TRS và FR-SET đạt; migration được kiểm thử |
| G11 · Hoàn thiện | Truy cập, hiệu năng, E2E và responsive | Bộ NFR chính đạt; ghi nhận kết quả thật |
| G12 · Google sync | Liên kết, OAuth, kéo/đẩy và xung đột | Tích hợp Google đạt test P1; tài khoản và phạm vi đã cấu hình |
| G13 · Triển khai | Build tĩnh, HTTPS và GitHub Pages | Bản phát hành chạy ổn định trên host tĩnh |
| G14 · PWA và nhiều thiết bị | Cài được, chạy offline; đồng bộ Android và Windows qua Drive | Mở lại app được khi mất mạng; hai thiết bị khớp dữ liệu và test hai trình duyệt đạt |

## Điều kiện chặn G12

| Điều kiện | Trạng thái |
|---|---|
| Google OAuth Client ID và Authorized JavaScript origin | Đã có Client ID local; production origin GitHub Pages còn chờ |
| API Google Calendar/Tasks và consent screen | Cần bật/kiểm tra trong Google Cloud trước khi test thật |
| Chu kỳ đồng bộ | Cần chốt sau khi G11 hoàn tất |
| Xung đột | Last-write-wins theo `updatedAt` |

Việc chi tiết, lỗi đã biết và câu hỏi chưa chốt chỉ theo dõi tại [TODO.md](TODO.md).

## Trạng thái phiên làm việc 18/12/2026

Nền G1–G10 đã được nối vào mã nguồn local-first: các store nghiệp vụ dùng IndexedDB qua `Repository`, PIN dùng Web Crypto, có Thùng rác 90 ngày, JSON backup/restore, RRULE/RDATE/EXDATE và test miền. G11 đã bổ sung ba phạm vi chuỗi lặp, xử lý nhiều Activity đang ghi, giới hạn PIN/JSON và cuộn Tuần rõ trên mobile. G12 đã bắt đầu với Token model, metadata liên kết và adapter kéo/đẩy; kiểm thử consent/API thật và production origin vẫn còn chờ.

## Trạng thái xác minh 22/12/2026

- Build production, unit test, test timezone và QA harness đã chạy lại và đạt.
- Playwright Chromium đã chạy lại ca offline PWA: tạo PIN, xác nhận service worker, tải lại offline và mở khóa đều đạt.
- Adapter/merge/backup Remediation đã có test đơn vị, nhưng Google OAuth, Drive thật, hai thiết bị, cài đặt Android/Windows và Lighthouse chưa có bằng chứng.

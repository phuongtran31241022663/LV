# Kiến trúc tổng quan

> **Cập nhật:** 22/12/2026 · **Liên quan:** [HLD](HLD.md) · [LLD](LLD.md) · [Lộ trình](../01-project/ROADMAP.md)

Kiến trúc đích của bản làm lại: ứng dụng web local-first, PIN cục bộ, IndexedDB và Google sync trực tiếp từ trình duyệt. Chi tiết: [HLD](HLD.md) · [LLD](LLD.md) · [Techstack](Techstack.md). Việc chưa làm: [TODO.md](../01-project/TODO.md).

## 1. Bức tranh chung

```mermaid
flowchart LR
  U([Người dùng]) --> SPA[React + Vite]
  SPA --> PIN[PIN cục bộ]
  SPA --> Repo[Repository]
  Repo --> IDB[(IndexedDB)]
  SPA --> OAuth[Google Identity Services Token model]
  OAuth --> API[Google Calendar + Tasks]
  OAuth -.dự kiến G14.-> Drive[Drive appDataFolder]
  SPA --> SW[Service worker + cache]
  SPA --> Pages[GitHub Pages]
```

Dữ liệu chính nằm trên trình duyệt. Google là kênh đồng bộ; không có backend PHP, MySQL hoặc cron trong kiến trúc v1.

## 2. Nguyên tắc

| Nguyên tắc | Hệ quả |
|---|---|
| Local-first | Mọi thao tác đọc/ghi đi qua `Repository`; giao diện không truy cập IndexedDB trực tiếp |
| Dữ liệu có phiên bản | Kho dữ liệu có migration; dữ liệu không đọc được chỉ báo lỗi, không tự xóa |
| Quy tắc nghiệp vụ thuần | Logic ngày, hạn Task, lặp, nhắc, đếm ngược và chia làn nằm trong `domain/` |
| Tách miền và giao diện | `features/` gọi Repository; `domain/` không import React |
| Đồng bộ là kênh phụ | Đọc/ghi dữ liệu không cần mạng; mở lại app khi offline nhờ service worker ([ADR 008](../../ADR/008-pwa-offline.md)). Đồng bộ chạy khi mở app, sau khi sửa, theo chu kỳ hoặc khi người dùng yêu cầu |
| Thiết kế theo token | `DESIGN.md` → script sinh token → các component dùng lớp ngữ nghĩa |

## 3. Cấu trúc thư mục đích

```
src/
  app/        layout, header, sidebar, provider, routing/view state
  features/   calendar, event, task, activity, countdown, trash, settings
  domain/     logic thuần: ngày, lặp, trạng thái, đếm ngược, nhắc
  data/       Repository, LocalRepository, migration, IndexedDB
  design/     DESIGN.md, token và theme
  test/       fixture và helper test
docs/         tài liệu sản phẩm, yêu cầu, kiến trúc và kiểm thử
scripts/      sinh token, mục lục và build tooling
```

## 4. Quyết định kiến trúc

| Quyết định | Lý do |
|---|---|
| React 19 + Vite + TypeScript strict | SPA tĩnh, triển khai đơn giản, kiểm tra kiểu chặt |
| IndexedDB qua Repository | Dữ liệu lớn và bền hơn localStorage |
| PIN cục bộ | Khóa truy cập cơ bản; mỗi thiết bị giữ PIN riêng, PIN không được đồng bộ |
| Google Token model + API trực tiếp | Giữ đúng v1 tĩnh, không có callback/backend; access token chỉ ở bộ nhớ |
| GitHub Pages | Host tĩnh HTTPS, không cần backend hay cron |
| Last-write-wins theo `updatedAt`, tính từng bản ghi | Xung đột đơn giản cho một người dùng |
| Drive `appDataFolder` làm điểm gặp nhau giữa thiết bị | Dữ liệu khớp giữa Android và Windows mà không cần server ([ADR 007](../../ADR/007-drive-appdata-sync.md), dự kiến G14) |
| PWA | Cài được và chạy offline ([ADR 008](../../ADR/008-pwa-offline.md)) |
| Không lưu quá hạn | Trạng thái Task được tính theo thời gian hiện tại |
| Thùng rác 90 ngày | Dọn khi app mở, vì không có tiến trình nền |

## 5. Luồng dữ liệu

1. Giao diện gọi Repository.
2. Repository ghi snapshot/entity vào IndexedDB và trả trạng thái mới.
3. Logic domain tính trạng thái và dữ liệu hiển thị.
4. Khi đồng bộ được yêu cầu, adapter Google đọc/thay đổi dữ liệu Google. Với đồng bộ nhiều thiết bị (dự kiến G14), bộ đồng bộ tải tệp trên Drive về và gộp theo từng bản ghi.
5. Bộ hợp nhất so `updatedAt` và ghi kết quả qua Repository.
6. Nút hoặc lần mở app kích hoạt đồng bộ; không có webhook, cron hoặc server.

## 6. Ranh giới bảo mật

- PIN bảo vệ truy cập UI cục bộ, không thay thế mã hóa hoặc bảo mật trên thiết bị mất trộm.
- Access token/refresh token Google chỉ tồn tại trong bộ nhớ của phiên G12; không lưu IndexedDB, localStorage hay backup. Metadata tài khoản và cursor đồng bộ không phải bí mật mới được lưu Repository. Xem [ADR 006](../../ADR/006-google-token-memory-only.md).
- Không gửi nội dung lịch ra analytics.
- Export/import JSON là do người dùng chủ động thực hiện.
- Tệp đồng bộ trên Drive không chứa PIN hay token; nó nằm trong Drive của người dùng, Google có thể đọc và ứng dụng không mã hóa thêm. Xem [ADR 007](../../ADR/007-drive-appdata-sync.md).

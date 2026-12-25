# Công nghệ

> **Cập nhật:** 20/12/2026 · **Liên quan:** [Kiến trúc](ARCHITECTURE.md) · [Quy ước](../01-project/CONVENTIONS.md)

## Công nghệ

| Lớp | Công nghệ | Trạng thái | Ghi chú |
|---|---|---|---|
| Ngôn ngữ | TypeScript strict, ES2022 | Đang dùng | |
| UI | React 19 | Đang dùng | |
| Build | Vite | Đang dùng | Xuất site tĩnh |
| CSS | Tailwind CSS 4 | Đang dùng | Đọc token sinh từ `DESIGN.md` |
| Icon | `lucide-react` | Đang dùng | |
| Font | Be Vietnam Pro | Đang dùng | Nạp nội bộ bằng gói npm; không còn gọi Google Fonts |
| Lưu trữ | IndexedDB | Đang dùng | Qua interface `Repository` |
| Chuỗi lặp | Tự viết `src/lib/rrule.ts` | Đang dùng | RFC 5545; chưa dùng thư viện `rrule` |
| Kiểm dữ liệu | Tự viết `src/domain/validation.ts` | Đang dùng | Chưa dùng Zod |
| Kiểm thử | Vitest | Đang dùng | Testing Library và Playwright: dự kiến, chưa cài |
| Đồng bộ Google | Calendar API, Tasks API, Google Identity Services Token model | Đang dùng (adapter) | Chưa test tài khoản Google thật |
| Đồng bộ nhiều thiết bị | Google Drive `appDataFolder` | Dự kiến (G14) | [ADR 007](../../ADR/007-drive-appdata-sync.md) |
| PWA, offline | `vite-plugin-pwa`, Workbox | Đang dùng | [ADR 008](../../ADR/008-pwa-offline.md); service worker chỉ đăng ký ở bản build |
| Gói | npm, Node 22 | Đang dùng | Không dùng pnpm |
| Hosting | GitHub Pages | Dự kiến (G13) | HTTPS, không server runtime |

Không dùng PHP, MySQL/MariaDB, localStorage làm kho chính hoặc InfinityFree trong bản làm lại.

## Lệnh đích

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy Vite |
| `npm run build` | Kiểm TypeScript và build tĩnh |
| `npm run tokens` | Sinh token CSS từ `DESIGN.md` |
| `npm run design:lint` | Kiểm token và thiết kế |
| `npx vitest run` | Chạy unit/component test |

## Tài liệu tham khảo

Các file khác dẫn theo mã `R<số>`.

| Mã | Tài liệu | Dùng cho |
|---|---|---|
| R3 | [Google Calendar — Events & Calendars](https://developers.google.com/workspace/calendar/api/concepts/events-calendars) | Mô hình Event/Calendar của Google |
| R4 | [Google Calendar — Synchronize resources efficiently](https://developers.google.com/calendar/api/guides/sync) | `syncToken`, `410 GONE` |
| R5 | [Google Tasks — Overview](https://developers.google.com/workspace/tasks/overview) | Mô hình Task/Task list của Google |
| R6 | [Google Tasks — tasks.list](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks/list) | `updatedMin`, `showDeleted` |
| R7 | [RFC 5545 — iCalendar](https://datatracker.ietf.org/doc/rfc5545/) | Quy tắc lặp `RRULE` |
| R8 | [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | `ETag`, `If-Match`, `412` (thay RFC 7232) |
| R9 | [WCAG 2.2 — SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Độ tương phản tối thiểu 4,5:1 |
| R11 | [Google Identity — Token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model) | OAuth cho ứng dụng web tĩnh, access token trong bộ nhớ |

Ghi chú: R8 thay thế RFC 7232 trước đây. Google authorization-code flow cần backend; G12 tạm dùng Token model để giữ kiến trúc v1 tĩnh. Nếu cần refresh token/offline sync về sau, phải mở lại quyết định kiến trúc.

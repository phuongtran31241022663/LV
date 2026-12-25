# LichViet

> **Cập nhật:** 22/12/2026 · **Liên quan:** [PRD](docs/01-project/PRD.md) · [TODO](docs/01-project/TODO.md)

LichViet là ứng dụng lịch và quản lý thời gian cá nhân bằng tiếng Việt, gộp **Calendar/Event, Task, Activity, Countdown** và Thùng rác trong một giao diện.

## Hướng làm lại

- Chỉ chạy trên web ở v1 (PWA, dùng trên Android và Windows); dữ liệu chính lưu IndexedDB trong trình duyệt.
- PIN cục bộ bảo vệ truy cập giao diện.
- Google sync nằm trong v1; G12 hiện dùng Google Identity Services Token model cho ứng dụng tĩnh, access token chỉ tồn tại trong bộ nhớ phiên.
- Không có backend PHP, MySQL/MariaDB, cron hoặc tài khoản máy chủ. Dữ liệu giữa các thiết bị dự kiến khớp nhau qua Drive của người dùng ([ADR 007](ADR/007-drive-appdata-sync.md)).
- Triển khai dự kiến trên GitHub Pages.
- Giờ cố định `Asia/Ho_Chi_Minh`; ngày `dd/MM/yyyy`; giờ 24 giờ; tuần bắt đầu Thứ Hai.

## Trạng thái

Mã nguồn hiện chạy theo kiến trúc local-first: UI dùng các store qua `Repository`, dữ liệu nghiệp vụ nằm trong IndexedDB, và PIN được băm cục bộ bằng Web Crypto. Các thư mục `api/` và tài liệu API/PHP cũ chỉ còn là di sản tham chiếu, không thuộc luồng ứng dụng v1.

- `npm run build`: đạt ngày 22/12/2026.
- `npm test`: 17 file, 88 test đạt, 4 test `it.fails` được kỳ vọng là vẫn còn lỗi.
- `npm run test:qa`: 25/25 đạt.
- `npm run test:e2e -- tests/e2e/offline.spec.ts --retries=0`: đạt 1/1; tải lại và mở khóa PIN khi offline bằng service worker đã chạy trên Chromium.
- `npm run design:lint`: không có lỗi, 31 cảnh báo token orphan hiện còn mở.

Các phần chưa phát hành: tài khoản Google thật/Drive thật, PWA cài đặt trên Android/Windows thật, toàn bộ visual baseline, matrix Chrome/Edge/Firefox/Safari, Lighthouse và một số finding trong QA tracker. Xem [TODO](docs/01-project/TODO.md) và [Test Report](docs/07-testing/Test-Report.md).

Sau giai đoạn G1, lệnh dự kiến:

```bash
npm install
npm run dev
npm run build
npm test
npm run test:tz
npm run test:qa
npm run tokens
npm run design:lint
npm run test:e2e
```

### Visual regression sau khi sửa UI

Chạy `npm run e2e:docker`; khi lỗi, xem ảnh actual/diff trong `test-results/` hoặc `npx playwright show-report`. Chỉ sau khi chủ dự án duyệt thay đổi giao diện mới cập nhật baseline bằng `npm run e2e:update:docker`. Ảnh xem nhanh do người lưu trong `QA/screenshots/` không được dùng làm baseline. Xem [QA README](QA/README.md#visual-regression-sau-khi-sửa-ui).

### Cấu hình Google local

Sao chép `.env.example` thành `.env.local` và điền `VITE_GOOGLE_CLIENT_ID`. G12 dùng Authorized JavaScript origin của Vite (mặc định `http://localhost:5173`); không điền client secret hoặc redirect URI backend. API Calendar và Tasks phải được bật trong Google Cloud trước khi thử liên kết.

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [ARCHITECTURE](docs/04-architecture/ARCHITECTURE.md) | Kiến trúc local-first, luồng dữ liệu và ranh giới bảo mật |
| [ROADMAP](docs/01-project/ROADMAP.md) | Lộ trình G0–G14 |
| [TODO](docs/01-project/TODO.md) | Việc chưa làm, câu hỏi mở và chưa kiểm thử |
| [CHANGELOG](CHANGELOG.md) | Lịch sử thay đổi |
| [AGENTS](AGENTS.md) | Quy tắc cho AI Coding Agent |
| [SECURITY](SECURITY.md) | Chính sách và kênh báo cáo bảo mật |
| [ADR](ADR/) | Quyết định kiến trúc |
| [SPEC](SPEC.md) | Bản đặc tả ngắn để bắt đầu implementation |
| [MEMORY](MEMORY.md) | Trạng thái dài hạn giữa các phiên làm việc |
| [SCRATCHPAD](SCRATCHPAD.md) | Ghi chú tạm, câu lệnh thử và link đang đọc |
| [QUESTIONS](QUESTIONS.md) | Câu hỏi trong phiên; câu hỏi lâu dài chuyển sang TODO |
| [COMMANDS](COMMANDS.md) | Câu lệnh terminal hay dùng |
| [PROMPTS](PROMPTS.md) | Prompt chuẩn cho AI Agent |

Tài liệu chi tiết:

- Sản phẩm: [PRD](docs/01-project/PRD.md), [SRS](docs/02-requirements/SRS.md), [FR](docs/02-requirements/FR.md)
- Thiết kế: [Experience](docs/03-experience/Experience.md), [DESIGN](docs/03-experience/DESIGN.md)
- Kiến trúc: [HLD](docs/04-architecture/HLD.md), [LLD](docs/04-architecture/LLD.md), [Techstack](docs/04-architecture/Techstack.md)
- Kiểm thử: [Test-Plan](docs/07-testing/Test-Plan.md), [Test-Cases](docs/07-testing/Test-Cases.md)

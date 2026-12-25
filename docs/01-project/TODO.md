# Chưa làm & câu hỏi còn mở

> **Cập nhật:** 25/12/2026 · **Liên quan:** [SRS](../02-requirements/SRS.md) · [Lộ trình](ROADMAP.md)

**Nơi duy nhất** ghi việc chưa làm, câu hỏi mở và lỗi đã biết. Các quyết định đã chốt không lặp lại ở tài liệu khác.

## 1. Câu hỏi chờ chủ dự án

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Đồng bộ tự động khi app mở: khoảng thời gian chính thức là bao lâu? | Đang chạy tạm 15 phút; cần chốt trước phát hành |
| 2 | Kênh riêng tư chính thức để nhận báo cáo bảo mật là gì? | Chưa chốt; cung cấp email hoặc kênh riêng trước khi phát hành |
| 3 | Nhắc việc khi app đang đóng trên Android: giữ "chỉ nhắc khi app đang mở" hay thêm Capacitor (nhắc cục bộ) hoặc Web Push (cần server nhỏ)? | Chưa chốt; PWA không nhắc được khi app đóng nếu không có server |
| 4 | Khi đã có đồng bộ Drive, đồng bộ Google Calendar/Tasks (G12) giữ thành nhập/xuất tùy chọn hay bỏ? | Đề xuất giữ tùy chọn, không chạy hai hệ đồng bộ hai chiều cùng lúc |
| 5 | Quyền `drive.appdata` có cần Google xét duyệt không? | Chưa tra; kiểm tra tài liệu Google trước khi làm đồng bộ Drive |
| 6 | Giữ dấu xóa mềm bao lâu để mục đã xóa không sống lại trên máy tắt lâu, trong khi Thùng rác dọn sau 90 ngày? | Cần thiết kế trước khi làm đồng bộ Drive |

**Đã chốt ngày 19/12/2026:** dùng trên Android và Windows, cần chạy offline, có thể mở cho người khác sau này. Hướng: PWA và đồng bộ qua Drive `appDataFolder`, xem [ADR 007](../../ADR/007-drive-appdata-sync.md) và [ADR 008](../../ADR/008-pwa-offline.md).

**Đã chốt ngày 18/12/2026:** đồng bộ tự động theo chu kỳ khi app mở; ngắt liên kết sẽ xóa Task đã liên kết khỏi máy nhưng giữ Task cục bộ; Task Overdue và Completed đều đẩy thành Completed trên Google Tasks; nếu Google không gửi giờ hạn thì luôn giữ giờ cục bộ. G12 tạm dùng Google Identity Services Token model cho app tĩnh: access token chỉ ở bộ nhớ, không dùng callback/backend redirect; khi token hết hạn phải cấp quyền lại. Chu kỳ tạm đặt 15 phút, cần xác nhận trước phát hành.

## 2. Việc cần làm theo giai đoạn

### G1–G2 · Nền tảng và lịch

- [x] Tạo repo React 19 + Vite + TypeScript strict mới.
- [x] Cài IndexedDB và migration theo phiên bản.
- [x] Dựng vỏ app, header, Sidebar, drawer và chế độ 320/1024 px.
- [x] Chọn hệ thống thiết kế bằng `awesome-design-md`.
- [x] Sinh và lint token cho theme sáng, tối, hệ thống.

### G3–G5 · Calendar, Event và nhắc

- [x] Tạo/sửa/xóa Calendar và Event.
- [x] Hoàn thành hiển thị Ngày, Tuần, Tháng, Năm và Lịch trình.
- [x] Triển khai RRULE, RDATE, EXDATE và giới hạn 730 lần cho dữ liệu/hiển thị.
- [x] Hỗ trợ ba phạm vi sửa/xóa chuỗi lặp.
- [x] Kiểm tra mốc nhắc 0–40320 phút và nhắc trong app.

### G6–G9 · Task, Activity và đếm ngược

- [x] Hoàn thành trạng thái, hạn và Task con một cấp.
- [x] Hoàn thành ma trận Eisenhower và Lớp Task.
- [x] Hỗ trợ Activity Thời điểm và Khoảng thời gian.
- [x] Hỏi tiếp tục khi mở lại bản đang ghi.
- [x] Thêm đếm ngược, chuông, tìm kiếm và phím tắt.

### G10–G11 · Dữ liệu và hoàn thiện

- [x] Cài PIN cục bộ.
- [x] Hoàn thành Thùng rác 90 ngày và khôi phục Calendar kèm Event.
- [x] Thêm xuất/nhập JSON, giới hạn tệp 5 MB và hiển thị lỗi khi IndexedDB đầy/bị chặn.
- [x] Viết unit cho các quy tắc miền bắt buộc; component/E2E còn chờ môi trường trình duyệt.
- [ ] Hoàn thiện kiểm responsive, bàn phím, tương phản và hiệu năng; responsive visual và touch target đang có finding QA-020.

### G12 · Google sync

- [x] Cấu hình Google Identity Services Token model và Client ID local; production origin GitHub Pages còn chờ.
- [x] Liên kết tài khoản; adapter lấy dữ liệu Event trong cửa sổ 30 ngày trước đến 365 ngày sau.
- [x] Kéo/đẩy Calendar, Event và Task ở mức adapter; cần test với tài khoản Google thật.
- [x] G12: access token chỉ trong bộ nhớ theo [ADR 006](../../ADR/006-google-token-memory-only.md), có cấp quyền lại, thu hồi và hết hạn.
- [x] Xử lý last-write-wins theo `updatedAt`.
- [x] Ngắt liên kết và xóa dữ liệu Google đã liên kết khỏi máy.
- [ ] Kiểm đồng bộ tăng dần, retry/backoff và xử lý 410/syncToken.

### G14 · PWA và đồng bộ nhiều thiết bị

- [x] PWA: manifest, icon, service worker lưu sẵn tài nguyên build ([ADR 008](../../ADR/008-pwa-offline.md)).
- [x] Bỏ liên kết Google Fonts khỏi `index.html`; thêm favicon.
- [x] Kiểm mở lại app khi mất mạng bằng script Playwright chạy tay (20/12/2026).
- [x] Đưa kiểm thử offline vào test tự động của repo (`npm run test:e2e -- tests/e2e/offline.spec.ts --retries=0`); Playwright Chromium đạt 1/1 ngày 22/12/2026.
- [ ] Cài thật và thử PWA trên Android và Windows.
- [x] Đồng bộ qua Drive `appDataFolder`: tải, gộp theo từng bản ghi, ghi lại ([ADR 007](../../ADR/007-drive-appdata-sync.md)). Đã triển khai tombstone, merge, Drive adapter foundation.
- [x] Loại PIN và thông tin xác thực Google khỏi tệp đồng bộ.
- [x] Quy tắc giữ dấu xóa so với dọn Thùng rác 90 ngày (câu hỏi 6): tombstone giữ vô thời hạn, không tự động purge trong v1.
- [x] Giao diện trạng thái đồng bộ và nút "Đồng bộ ngay"; runtime Drive thật còn cần kiểm thử.
- [ ] Đồng bộ tự động: khi mở app, sau khi sửa, theo chu kỳ.
- [ ] Cài Testing Library và Playwright; test hai trình duyệt giả lập hai thiết bị.

### G13 · Triển khai

- [ ] Cấu hình GitHub Pages (đã thêm `.github/workflows/pages.yml` ngày 25/12/2026; chờ đẩy mã lên GitHub, bật Pages → Source: GitHub Actions và kiểm link thật).
- [ ] Kiểm HTTPS, đường dẫn assets và OAuth redirect (đã kiểm đường dẫn tương đối trên `/lichviet/` và lưu dữ liệu khi đóng/mở lại bằng Playwright local ngày 25/12/2026; chưa kiểm HTTPS/điện thoại thật và chưa làm OAuth).
- [x] Rà soát dữ liệu không rời trình duyệt ngoài khi người dùng chủ động đồng bộ (25/12/2026: quét mã nguồn chỉ thấy `fetch`/URL ngoài trong `driveAdapter.ts`, `googleAuth.ts`, `googleSync.ts`; chạy Playwright trên bản build không có `.env.local` ghi nhận 0 request ngoài).

## 3. Lỗi đã biết

Số lỗi theo báo cáo kiểm tra ngày 22/12/2026. Lỗi 1–4 (sửa chuỗi lặp mất dữ liệu, xóa lịch xóa sự kiện trên Google, chuỗi lâu năm không hiện, kéo thả dời cả chuỗi) đã sửa ngày 23/12/2026; lỗi 2 mới thử với Google giả lập.

Lỗi 8–11 (ẩn/hiện lịch, nhắc mặc định, nhắc sự kiện cả ngày, chế độ xem mặc định) đã sửa ngày 24/12/2026. **Đã chốt:** sự kiện cả ngày nhắc 09:00 ngày hôm trước.

Lỗi 5–7, 12–14 và việc chọn phạm vi khi xóa từ bảng chi tiết đã sửa ngày 24/12/2026, có test trong `tests/e2e/known-bugs.spec.ts`.

**Còn lại, chưa sửa:**

- Chuỗi lặp dừng ở lần thứ 730 như Google Calendar (BR-07, chốt 24/12/2026); ngày dừng app tính chưa được đối chiếu với tài khoản Google thật.

**Đồng bộ (đọc từ mã hoặc chưa thử thật):**

- Thiết bị thứ hai nhận sự kiện qua Drive không có `googleEventId`, liên kết Google ở đó có thể tạo sự kiện trùng.
- Chuyển sự kiện sang lịch khác tạo bản mới bên Google, bản cũ còn lại.
- Lịch Google đã xóa trên máy có thể hiện lại sau khi Thùng rác dọn (90 ngày), hoặc khi thiết bị khác nhận tên/màu mới từ Google rồi mới đồng bộ Drive.
- Bỏ lặp chỉ gửi lên Google khi sự kiện nằm trong cửa sổ đồng bộ; quy tắc app không đọc được thì giữ nguyên bên Google.
- Khôi phục một sự kiện của lịch đã xóa chỉ đưa lại lịch và đúng sự kiện đó; các sự kiện khác khôi phục từng cái.

**Giao diện và kiểm thử:**

- Sự kiện thuộc lịch đang ẩn cũng không xuất hiện ở Đếm ngược và chuông nhắc; FR-CAL-006 chỉ nói lưới lịch, cần xác nhận.
- Mở form sự kiện ngay trong tích tắc đầu sau khi mở khóa, trước khi nạp xong danh sách lịch, sẽ báo chưa có lịch.
- E2E mới phủ xóa theo phạm vi và Hoàn tác; sửa và kéo thả theo phạm vi mới thử tay bằng script Chromium ngày 23/12/2026.
- Đếm ngược chỉ hiện lần kế tiếp của mỗi chuỗi lặp; chuông nhắc sự kiện chỉ xét 60 ngày tới. FR-CDN-004 không nói rõ, cần xác nhận.
- Hộp thoại Activity đang ghi: E2E mới phủ nút Hủy; Kết thúc và Để nguyên trong hộp thoại chưa có test.
- Một số nhãn trong form Event/Công việc chưa liên kết trực tiếp với ô nhập (`for`/`id`); cần rà soát cùng screen reader.
- Đã có browser smoke test Chromium và ảnh 1440/390 px; E2E đầy đủ trên Chrome/Edge/Firefox/Safari, đọc màn hình và hiệu năng vẫn chưa chạy.

## 4. Chưa kiểm thử

- Trình duyệt hiện hành: Chrome, Edge, Firefox, Safari.
- Responsive ở 320, 640, 1024 và 1440 px.
- Migration IndexedDB và dữ liệu JSON.
- Quy tắc Task, chuỗi lặp, Activity, Thùng rác và nhắc.
- OAuth/Google sync và xung đột.
- Cài PWA thật trên Android và Windows; đồng bộ Drive giữa hai thiết bị.
- Lighthouse, hiệu năng và GitHub Pages.
- CI: CHANGELOG nhắc `.github/workflows/ci.yml` nhưng bản zip nhận ngày 22/12/2026 không có tệp này (và `package-lock.json`); cần kiểm ở repo gốc.

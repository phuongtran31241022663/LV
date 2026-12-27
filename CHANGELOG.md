# Nhật ký thay đổi

> **Cập nhật:** 26/12/2026 · **Liên quan:** [TODO](docs/01-project/TODO.md) · [Lộ trình](docs/01-project/ROADMAP.md)

Tất cả thay đổi đáng chú ý được ghi tại file này. Định dạng tham khảo Keep a Changelog và Semantic Versioning.

## [Unreleased]

### Changed
- 27/12/2026: thêm thông báo `"Có bản cập nhật mới"` với nút **Cập nhật** (`src/lib/pwa.ts`, `src/components/UpdateBanner.tsx`, `src/main.tsx`) và kiểm tra bản mới khi quay lại app (`visibilitychange`), giữ nguyên ADR 008 (không tự tải lại khi đang sửa). Hoàn thiện Cài đặt trên điện thoại (`SettingsWorkspace.tsx`): nâng vùng chạm các nút Google/Lịch/Chủ đề/select lên `>= 44 px` trên mobile, giãn ngang nút Google, và đồng bộ lịch sử trình duyệt để nút Back của Android quay về danh sách nhóm. Thêm `tests/e2e/mobile-settings.spec.ts`.
- 27/12/2026: mục Lịch dùng phím mũi tên để đổi ngày đang chọn (`←`/`→` 1 ngày, `↑`/`↓` 1 tuần, `keyboardNav.ts`); ngày đang chọn có viền trong tuần/tháng/năm; panel Chi tiết thêm nút ‹ › cạnh tên ngày. Cập nhật `FR-UX-002`.
- 26/12/2026: Toast không còn chặn thao tác với nội dung bên dưới; nút Hoàn tác/Đóng vẫn nhận click. Sửa trường hợp chạm sự kiện lịch trên điện thoại bị lớp thông báo che.
- 26/12/2026: bỏ câu mô tả dưới tiêu đề Hoạt động/Đếm ngược; chuyển lọc trạng thái Công việc sang dropdown, giữ Danh sách/Ma trận Eisenhower dạng segment control và căn thống kê sang phải đối diện tiêu đề.
- 26/12/2026: Cài đặt trên điện thoại (`< md`) đổi từ dải tab cuộn ngang sang danh sách nhóm → trang chi tiết có nút quay lại; nút thao tác giãn hết chiều ngang; chừa đáy cho cụm điều hướng nổi (`SettingsWorkspace.tsx`). Desktop giữ bố cục hai cột.
- 26/12/2026: lịch trên màn hình hẹp (`< lg`) theo phương án C chủ dự án chốt: segment 5 chế độ, một hàng tiêu đề với chuông và menu ⋮, bảng phẳng tràn hai mép cuộn theo cả trang, vuốt ngang chuyển kỳ (`useSwipe.ts`, `mobileCalendar.ts`), nút nổi tạo sự kiện và về hôm nay. Ô lịch tuần/tháng chỉ hiện tên. Thêm `tests/e2e/mobile-calendar.spec.ts`.
- 26/12/2026: chuẩn hóa `WeekTable.css` theo design system (`var(--font-sans)`, `var(--space-xs)`/`var(--space-sm)`, `tabular-nums`, nền tiêu đề `--c-panel`, ô ngoài tháng `--c-panel-soft` với opacity 0.7).
- 25/12/2026: thay giao diện lịch tháng và tuần bằng bảng HTML thuần trong `CalendarGrid.tsx`, thêm `MonthTable.tsx`, dùng `WeekTable.css` theo token ngữ nghĩa và giữ tùy chọn ẩn cuối tuần.
- 25/12/2026: chuyển ô tìm kiếm trên mobile (`< lg`) thành floating search bar dưới cùng (`MobileFloatingNav.tsx`), đặt nút điều hướng nổi ngay phía trên sát mép phải; header mobile thu gọn thành 1 hàng. Bỏ nút Hồ sơ (`ProfileModal.tsx`) và chuyển nút **Đăng xuất** (xóa mã phiên PIN) vào **Cài đặt → Giao diện & định dạng** (`SettingsWorkspace.tsx`). Cập nhật `FR-UX-006`, `FR-UX-007`, `LoginGate.tsx`, `Toast` và `tests/e2e/offline.spec.ts`.
- 25/12/2026: bỏ phím tắt toàn cục (`N`, `/`, `Ctrl/Cmd+K`) trong `src/App.tsx`, gỡ nhãn `Ctrl K` khỏi ô tìm kiếm (`TopHeader.tsx`) và gỡ `(phím N)` khỏi tooltip `Tạo sự kiện` (`CalendarToolbar.tsx`). Giữ nguyên `Esc`/`Tab` truy cập cho hộp thoại/popover. Cập nhật `FR-UX-001`, `FR-UX-002`.
- 25/12/2026: bỏ `Sidebar` và nút `Menu` trên mobile/tablet (`< lg`, chỉ render `Sidebar` khi `isDesktop` trong `src/App.tsx` và ẩn nút menu ở `TopHeader.tsx`). Thêm checkbox bật/ẩn lịch vào **Cài đặt → Lịch của tôi** (`SettingsWorkspace.tsx`) để không mất `FR-CAL-005` trên mobile. Cập nhật `FR-UX-007`.
- 25/12/2026: thêm mã phiên cục bộ ngẫu nhiên hạn 7 ngày (`src/lib/session.ts`, `LoginGate.tsx`, `src/lib/session.test.ts`) để không phải nhập lại PIN mỗi lần mở; xóa khi Đăng xuất. Thêm `MobileFloatingNav.tsx` (góc dưới phải, `< lg`, bỏ dấu chevron, trượt dọc chuyển mục ngay) dùng chung `PRIMARY_NAV` (`src/lib/navigation.ts`) với `Sidebar.tsx`. Bỏ `Fab.tsx` và thêm nút **Tạo sự kiện** vào `CalendarToolbar.tsx`. Cập nhật `FR-SET-003`, `FR-UX-001`, `FR-UX-007`, `BR-24`, `index.html` (`viewport-fit=cover`) và vị trí `Toast` trên mobile.
- 25/12/2026: chuyển thanh bên (`src/components/Sidebar.tsx`) trên màn hình hẹp (`< lg`, mobile/tablet) về bên trái cho thống nhất mọi kích thước màn hình (`left-0`, `-translate-x-full`, `border-r`).
- 25/12/2026: `.github/workflows/pages.yml` truyền biến môi trường `VITE_GOOGLE_CLIENT_ID` từ GitHub Actions Repository Variable (`vars.VITE_GOOGLE_CLIENT_ID`) vào bước `npm run build` để triển khai `/LV/`. Chưa kiểm đăng nhập Google thực tế.
- 24/12/2026: AGENTS.md thêm bảng "việc → đọc gì → chứng minh bằng gì", thứ tự ưu tiên khi nguồn mâu thuẫn, ràng buộc phủ định và rà soát độc lập; sửa cấu trúc thư mục ghi sai.
- 24/12/2026: thêm `src/docs.consistency.test.ts` (liên kết, đường dẫn trong AGENTS.md, mã yêu cầu, giới hạn BR-07); sửa liên kết hỏng ở ROADMAP; thêm mẫu giao việc và rà soát vào PROMPTS.md.
- `AGENTS.md`: thêm mục 0 bắt buộc tự phản biện trước khi làm, và yêu cầu dừng để báo cáo sau mỗi nhóm việc.

### Fixed
- 26/12/2026: sửa tiêu đề tuần trong `WeekTable.tsx` dùng `days[days.length - 1]` thay vì `days[6]` để không lỗi khi tắt cuối tuần (`showWeekend = false`).
- 24/12/2026: form sự kiện cho biết ngày chuỗi không giới hạn dừng lại (730 lần, như Google Calendar; FR-EVT-015), bỏ câu ghi chú nội bộ đang hiện cho người dùng.
- 24/12/2026: Hoàn tác khôi phục được công việc (kèm việc con bị xóa cùng lúc) và phần chuỗi lặp vừa xóa (FR-TRS-003).
- Xóa sự kiện lặp từ bảng chi tiết hỏi phạm vi: chỉ lần này, lần này trở đi, toàn bộ chuỗi (FR-EVT-021).
- "Kết thúc" hoạt động đã qua ngày ghi đúng ngày giờ kết thúc và thời lượng (FR-ACT-006).
- Một hoạt động đang ghi cũng được hỏi khi mở lại app (FR-ACT-008).
- Đếm ngược và chuông nhắc không còn phụ thuộc khoảng lịch đang xem; mỗi chuỗi lặp hiện lần kế tiếp, bấm vào mở được chi tiết (FR-CDN-004).
- 24/12/2026: Sidebar có danh sách "Lịch của tôi" để ẩn/hiện lịch (FR-CAL-005, 006).
- Sự kiện mới được điền nhắc mặc định: 10 phút (có giờ) hoặc 09:00 ngày hôm trước (cả ngày); đổi FR-EVT-009, FR-REM-008, BR-09 theo quyết định ngày 24/12/2026.
- Mở app bằng chế độ xem mặc định trong Cài đặt; không còn nhớ chế độ xem lần trước (FR-DSP-008).
- Sự kiện Google dùng nhắc mặc định hiện đúng mốc và không bị mất nhắc khi sửa trong LichViet.
- 23/12/2026: sửa hoặc kéo một lần trong chuỗi lặp không còn làm mất dữ liệu; kéo thả hỏi phạm vi; ngày kết thúc, thứ/thứ n và ngoại lệ đi theo chuỗi (`src/domain/seriesEdit.ts`).
- Xóa lịch không gửi `DELETE` lên Google, kể cả sau khi khôi phục hoặc đồng bộ qua Drive: thêm trường `deletedWithCalendarAt` (FR-CAL-009). Chưa thử tài khoản thật.
- Chuỗi hằng tuần, tháng, năm bắt đầu nhiều năm trước hiển thị lại được (`src/lib/rrule.ts`).
- Sửa sự kiện đã liên kết Google giữ liên kết (không tạo bản trùng); xóa ghi chú, địa điểm, quy tắc lặp được gửi lên Google; kéo Calendar không đổi thì không làm mới `updatedAt`.
- TODO: ghi lỗi còn lại và bỏ dấu `[x]` ở mục chưa đạt.

### Added
- 25/12/2026: thêm `.github/workflows/pages.yml` để build và triển khai `dist/` lên GitHub Pages qua GitHub Actions (`push` nhánh `main` và `workflow_dispatch`). Chưa đẩy lên GitHub và chưa kiểm link/điện thoại thật.
- Xác minh ngày 22/12/2026: production build, unit suite, QA harness, design lint và Playwright offline PWA đều chạy lại; tài liệu trạng thái được cập nhật để tách kết quả đã chạy khỏi phần chưa kiểm thử.
- Visual regression: `e2e/visual.spec.ts` chụp lịch/dialog/settings/sync/offline và sidebar tại 320/375/768/1024/1440; fixture IndexedDB/PIN/Drive mock cố định, Chromium Docker `v1.66.1-noble`, scripts `e2e*`, giữ actual trong `test-results/`, không tự tạo baseline. QA-016 đã pass drawer trên Chromium local; touch target <44 px được ghi nhận là QA-020 Open.
- `.github/workflows/ci.yml` chạy E2E trong image Playwright trùng phiên bản và upload report/artifacts khi fail; thêm hướng dẫn visual regression vào README và QA README.
- Remediation Phase 12/13: backup conflict/tombstone merge, atomic Drive apply boundary, PWA SVG icon assets/source regression, Drive sync UI/status/lifecycle and Drive integration test; QA-002/006/010/011 đã được Phase 13 xác minh `Verified`.
- QA audit tương tác Phase 01–11: bổ sung báo cáo tổng hợp, review độc lập, test automation/coverage, accessibility/performance/responsive/reliability và 18 finding trong `QA/04-ISSUE-TRACKER.md`; vòng dừng tại cổng duyệt Phase 12 với 4 release blocker còn mở.
- Bộ SQA/QC tự chạy: `QA/` (PROTOCOL, 13 phase trong `phases.json`, 13 file vai trò trong `QA/roles/`, `00-KNOWN-LEADS.md`, README), `scripts/qa.mjs` (điều phối, guard chế độ Audit, kiểm tra deliverable, cổng duyệt sửa lỗi), `scripts/qa-auto.mjs` (chạy tự động mỗi phase một phiên agent), `scripts/qa.test.mjs` (25 test của bộ điều phối) và các script `qa:*`, `typecheck`, `test:tz`, `test:qa`.
- `.github/workflows/ci.yml`: typecheck, unit test ở hai múi giờ, test bộ QA, build và E2E Playwright. `CLAUDE.md` trỏ tới `AGENTS.md`; thêm mục 8 "SQA/QC tự động" vào `AGENTS.md`.
- `package-lock.json` (bản zip trước đó không có).
- `src/lib/rrule.regression.test.ts`: test tái hiện lỗi L-01 (chuỗi lặp hằng ngày không kết thúc biến mất sau 730 lần xuất hiện), viết bằng `it.fails` nên suite vẫn xanh cho tới khi lỗi được sửa.
- G14 tombstone, merge và Drive adapter foundation: `src/domain/entities.ts` thêm `TombstoneEntity`, `"tombstones"` store; `DATABASE_VERSION` 2 với migration tạo store `tombstones` riêng (không bịa tombstone cho dữ liệu cũ); `permanentDelete`/`purgeExpired`/`restore` tạo/xóa tombstone trong cùng transaction IndexedDB.
- `src/domain/syncTypes.ts`: `SyncSnapshot` type riêng cho Drive sync, không chứa PIN/token/Google linkage fields.
- `src/domain/merge.ts`: `mergeRecord` và `mergeSnapshots` logic thuần, không import React/IndexedDB/Repository; `updatedAt` lớn hơn thắng, bằng nhau thì xóa/tombstone thắng, không giữ payload và tombstone đồng thời.
- `src/data/driveSync.ts`: sanitize/rehydrate/validateSnapshot, `createSyncSnapshot`, `applyMergedSnapshot`, `syncDrive` coordinator (tạo local → pull remote → merge → ghi repo → pull lại → push, retry giới hạn).
- `src/data/driveAdapter.ts`: Drive v3 adapter `files.list` (spaces=appDataFolder), `files.get` (alt=media), multipart create/PATCH upload, `googleFetchText` với Authorization/retry/backoff.
- `src/lib/googleAuth.ts`: thêm scope `drive.appdata` vào `GOOGLE_SCOPES`.
- Unit test: `src/domain/merge.test.ts` (18 test), `src/data/driveSync.test.ts` (11 test), `src/data/driveAdapter.test.ts` (9 test).
- Cập nhật ADR 007 với quy tắc tombstone, SyncSnapshot, merge và Drive concurrency.
- Thêm `@playwright/test`, cấu hình `playwright.config.ts` chạy build + preview và test `tests/e2e/offline.spec.ts`: tạo PIN online, xác nhận service worker kiểm soát trang, tắt mạng, tải lại, mở khóa PIN và vào lại app.
- [ADR 007](ADR/007-drive-appdata-sync.md) đồng bộ nhiều thiết bị qua Drive `appDataFolder` và [ADR 008](ADR/008-pwa-offline.md) PWA chạy offline; thêm giai đoạn G14 vào Lộ trình và TODO, cùng 4 câu hỏi mở mới.

### Changed
- Sửa 7 lỗi kiểu TypeScript trong `src/data/driveSync.test.ts` (chỉ file test, không đổi hành vi) để `npx tsc -b` và `npm run build` xanh trở lại.
- Sửa tài liệu cho khớp thực tế: bỏ mô tả OAuth PKCE (AGENTS, SPEC, SCRATCHPAD, ADR 003), bảng công nghệ ghi rõ `rrule` và Zod chưa dùng (tự viết), ghi nhận chưa có service worker nên chưa chạy offline từ đầu, và cập nhật mô tả "một thiết bị" thành Android và Windows.
- Sửa theo báo cáo UI Score 19/12/2026: thêm token `hairline-control` / `dark-hairline-control` (`>= 3:1`, WCAG 1.4.11) cho viền ô nhập, select, textarea và nút viền mảnh; `hairline` chỉ còn dùng cho đường chia và viền thẻ (C2).
- Thêm lớp `icon-btn` (`32 px`, `44 px` khi `pointer: coarse`) cho mọi nút chỉ có biểu tượng; nâng control chính ở TopHeader, CalendarToolbar, Công việc, Đếm ngược và Hoạt động lên `44 px` trên mobile/cảm ứng (L1).
- Quy khoảng cách lẻ (`0.5/1.5/2.5/3.5`) về thang `4/8/12/16 px` và gộp `text-[10px]`/`text-[11px]` về `text-xs`; `text-3xl` của Đếm ngược về `text-2xl`, còn 6 cỡ chữ (L4, T4, K1).
- Thanh tiến độ công việc con animate bằng `transform: scaleX()` thay vì `width` (Mo1); nút sửa/xóa công việc con hiện khi focus hoặc trên cảm ứng.
- Đưa `--c-panel-soft` của chế độ tối vào `DESIGN.md` (`dark-surface-soft`), không còn mã hex trong `theme.css` (C4).
- Bắt đầu G12 theo phương án app tĩnh: dùng Google Identity Services Token model, cấu hình Client ID qua `.env.local`, không dùng backend redirect hay lưu token lâu dài.
- Thêm metadata liên kết Google cho Calendar/Event/Task, adapter kéo/đẩy Calendar/Tasks, đồng bộ 30 ngày trước–365 ngày sau và chu kỳ 15 phút khi app mở.
- Thêm giao diện liên kết, đồng bộ ngay, ngắt liên kết có xác nhận; ngắt liên kết xóa dữ liệu Google đã liên kết khỏi IndexedDB nhưng không xóa dữ liệu trên Google.
- Cập nhật tài liệu kiến trúc/ADR/TODO để không còn mô tả sai PKCE/backend cho phương án Token model.
- Chuẩn hóa chữ giao diện sang tiếng Việt, bỏ mã roadmap khỏi nhãn người dùng, bỏ điều khiển giả lập mất mạng và thống nhất font Be Vietnam Pro đã được đóng gói.
- Làm rõ yêu cầu độ dài PIN ngay trên màn hình và giới hạn độ dài nhập ở 12 chữ số.
- Giữ nút tạo nhanh đủ tương phản khi hover, dùng radius 8px và hiển thị nhãn hành động thay vì chỉ biểu tượng.
- Đồng bộ scrim dialog theo theme và đưa góc khung lịch về radius 8px.
- Ghi nhận việc rà soát `for`/`id` của một số nhãn form và kiểm thử screen reader còn lại trong TODO.
- Ẩn panel chi tiết ngày theo mặc định; thêm nút bật/tắt và chuyển sang ngăn trượt ở màn hình hẹp.
- Hoàn thiện ba phạm vi sửa/xóa chuỗi lặp, hộp thoại xử lý nhiều Activity đang ghi, giới hạn PIN và tệp JSON 5 MB.
- Cải thiện vùng cuộn ngang và thanh cuộn hiển thị rõ cho lịch Tuần trên mobile.
- Cấu hình asset tương đối và workflow GitHub Pages cho build/deploy tĩnh G13.
- Bắt đầu nền G1 với kiểu dữ liệu miền và Repository IndexedDB; cập nhật tài liệu hiện trạng và các quyết định Google sync đã được chủ dự án chốt ngày 18/12/2026.
- Thêm `RepositoryProvider` vào điểm khởi chạy và sửa cách chờ transaction IndexedDB để không bỏ lỡ sự kiện hoàn tất.
- Chuyển `useCalendarStore` sang đọc/ghi Calendar và Event bằng IndexedDB, gồm xóa mềm, khôi phục và xóa dữ liệu khi ngắt tài khoản.
- Chuyển `useTaskStore` sang IndexedDB, giữ Task quá hạn là trạng thái tính từ hạn và hỗ trợ Task con, thùng rác, khôi phục, xóa vĩnh viễn.
- Chuyển `useActivityStore` sang IndexedDB, giữ các quy tắc Thời điểm, Khoảng thời gian, In Progress, Completed và Cancelled.
- Thêm PIN cục bộ PBKDF2 qua Web Crypto, lưu cài đặt trong IndexedDB và khóa phiên cục bộ.
- Thêm JSON backup/restore hợp nhất, không xuất PIN hoặc thông tin xác thực Google.
- Thêm kiểm tra dữ liệu miền, khai triển RRULE/RDATE/EXDATE cho khoảng đang xem và danh sách mốc nhắc trong app.
- Thêm Vitest với các kiểm thử hạn Task, lặp, nhắc, Activity, validation và định dạng backup.
- Chốt ADR 006: Google access/refresh token chỉ tồn tại trong bộ nhớ G12, không lưu IndexedDB/localStorage/backup.
- Hoàn thiện accessibility cho hộp thoại (Esc, giữ Tab trong hộp thoại, `aria-labelledby`), tìm kiếm Event/Task/Activity, thao tác chip Countdown và nhãn truy cập Matrix/màu.
- Ẩn các thao tác Google trước G12; phần Cài đặt/Calendar/Profile chỉ hiển thị trạng thái “Sắp có ở G12”.

### Added
- Chuẩn tài liệu gốc cho repo: README, AGENTS, ROADMAP, TODO, ARCHITECTURE và CHANGELOG.
- Lộ trình làm lại G0–G13 với Google sync trong v1.
- Thêm `SECURITY.md`, `.env.example`, `.editorconfig`, mẫu Issue và thư mục ADR.
- Thêm bộ file bộ nhớ/quy trình: `SPEC.md`, `MEMORY.md`, `SCRATCHPAD.md`, `QUESTIONS.md`, `COMMANDS.md` và `PROMPTS.md`.

### Changed
- Định hướng kiến trúc sang React/Vite/TypeScript, IndexedDB và GitHub Pages.
- TODO chuyển sang danh sách theo giai đoạn và câu hỏi chờ chủ dự án.

### Removed
- Loại PHP, MySQL/MariaDB, InfinityFree và localStorage làm kho chính khỏi kiến trúc đích.

## [0.1.0] - 17/12/2026

### Added
- Tài liệu sản phẩm, yêu cầu, thiết kế, kiến trúc và kiểm thử trong `docs/`.
- Script tự sinh mục lục Markdown và quy ước viết tài liệu.

### Changed
- Gom việc chưa làm và câu hỏi mở vào `docs/01-project/TODO.md`.
- Áp dụng quy tắc Event cả ngày, quá hạn Task và đăng nhập vào tài liệu yêu cầu.

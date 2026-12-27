# Bộ nhớ dự án

> **Cập nhật:** 27/12/2026

## Hiện trạng

- Repo bắt đầu từ prototype React/TypeScript có API PHP/MySQL cũ; phần API cũ không còn được gọi trong luồng hiện tại.
- Calendar/Event, Task, Activity và Settings hiện dùng các store qua `Repository` IndexedDB; theme cũng được lưu trong Settings.
- `RepositoryProvider` mở cơ sở dữ liệu `lichviet` phiên bản 2, chạy dọn Thùng rác 90 ngày khi mở app và đóng kết nối khi rời ứng dụng. Store `tombstones` được tạo trong migration v1 → v2.
- `LoginGate` dùng PIN cục bộ; chỉ lưu salt và hash PBKDF2 trong IndexedDB, không lưu PIN dạng rõ.
- Có JSON backup/restore hợp nhất, loại PIN và thông tin xác thực Google khỏi tệp xuất.
- Event lưu và khai triển RRULE/RDATE/EXDATE trong khoảng đang xem; UI sửa/xóa theo ba phạm vi đã được triển khai.
- Hộp thoại giao diện dùng `useDialogA11y`: Esc đóng, Tab được giữ trong hộp thoại, tiêu đề nối bằng `aria-labelledby`.
- Ô tìm kiếm lọc Event, Task và Activity theo tiêu đề/ghi chú; chip Countdown mở mục tương ứng; nút màu và Matrix có nhãn truy cập.
- Google UI đã có liên kết, đồng bộ thủ công và trạng thái ngắt liên kết; Calendar/Task có thể chọn tài khoản sau OAuth.
- ADR 006 chốt access/refresh token Google chỉ ở bộ nhớ phiên G12, không lưu IndexedDB/localStorage/backup.
- Các thư mục `api/` và tài liệu API/PHP cũ được giữ như di sản tham chiếu, không phải kiến trúc đích.
- G11 đã có ba phạm vi sửa/xóa chuỗi lặp, hộp thoại nhiều Activity đang ghi, giới hạn 5 lần PIN và giới hạn import JSON 5 MB; thanh cuộn Tuần đã hiển thị rõ trên mobile.
- Rà soát giao diện thủ công ngày 18/12/2026: chuẩn hóa nhãn Event/Task thành Sự kiện/Công việc, bỏ mã G12 khỏi UI và nút giả lập trạng thái offline, thống nhất font Be Vietnam Pro, làm rõ/giới hạn ô PIN, sửa FAB và scrim; chỉ onboarding PIN được xem trực tiếp do chưa đăng nhập. Một số label field và screen-reader vẫn cần rà soát.
- Roadmap đích là G0–G14.
- Kiến trúc đích là React 19, Vite, TypeScript strict và IndexedDB.
- G12 dùng Google Identity Services Token model/Google APIs cho app tĩnh; access token chỉ ở bộ nhớ, không có backend redirect.
- Triển khai dự kiến trên GitHub Pages.
- Không dùng PHP, MySQL/MariaDB, localStorage làm kho chính hoặc InfinityFree.

## Quyết định đã chốt

- PIN cục bộ thay đăng nhập server.
- Chỉ nhắc khi app đang mở.
- Be Vietnam Pro, bo góc 8 px.
- Event cả ngày dùng ngày cuối inclusive.
- Task chỉ ngày quá hạn lúc 00:00 ngày kế tiếp.
- Task có giờ quá hạn khi giờ thực tế lớn hơn đúng hạn.
- Ngày 18/12/2026: người dùng chốt Google sync định kỳ khi app mở; khi ngắt tài khoản xóa Task liên kết khỏi máy; Overdue/Completed cùng ánh xạ thành Completed trên Google Tasks; luôn giữ giờ hạn cục bộ nếu Google không gửi giờ.
- Khoảng đồng bộ cụ thể và kênh báo cáo bảo mật vẫn mở trong TODO.
- Người dùng cho phép phản biện tài liệu/giả định do AI tạo; không xem tài liệu cũ là bằng chứng quyết định kỹ thuật đã được người dùng hiểu hoặc duyệt.

- 24/12/2026: lịch và sự kiện lặp làm giống Google Calendar và khớp API của nó; chuỗi lặp giữ giới hạn 730 lần.
- 24/12/2026: sự kiện cả ngày nhắc mặc định 09:00 hôm trước (900 phút).

## Việc ưu tiên tiếp theo

- 27/12/2026: kiểm tra `D:\Downloads\lichviet-cai-dat-mobile` (trùng `SettingsWorkspace.tsx` đã có ở commit `b233c62`, GitHub Pages run `52052871580` đã deploy `index-CyvQWhlX.js` chứa code mới). Nguyên nhân bản cài cũ vẫn hiện giao diện cũ: `src/lib/pwa.ts` chưa xử lý `onNeedRefresh`/`SKIP_WAITING` nên SW cũ tiếp tục phục vụ cache cũ. Đã thêm `UpdateBanner` (vẫn giữ `registerType: "prompt"` theo ADR 008) và `visibilitychange` update check; nâng vùng chạm Cài đặt mobile lên `>= 44 px`, giãn ngang nút Google, đồng bộ `history.pushState`/`popstate` cho nút Back Android, và thêm `tests/e2e/mobile-settings.spec.ts`. Chưa push lên GitHub và chưa thử máy thật.

- 26/12/2026: sửa click-through cho Toast để chạm mục lịch trên mobile mở được chi tiết khi Toast còn hiển thị; đã tái hiện và kiểm bằng Playwright Chromium giả lập, chưa thử máy thật.

- 26/12/2026: tinh gọn tiêu đề Hoạt động/Đếm ngược; bộ lọc trạng thái Công việc là dropdown, chế độ xem là segment control, thống kê căn phải cạnh tiêu đề. Chưa kiểm tra máy thật.

- 26/12/2026: sửa bố cục Cài đặt trên điện thoại (xem CHANGELOG). Đã chụp kiểm ở 320/390/1280 px trên Chromium giả lập; chưa thử máy thật. Nút Back của Android chưa quay về danh sách nhóm.

- 26/12/2026: đã làm phương án C cho lịch trên điện thoại (xem CHANGELOG). Build và test đơn vị chạy xong; 6 test vuốt/bố cục đạt trên Chromium giả lập; chưa thử trên điện thoại thật. 12 test E2E cũ không đạt, giống hệt bản trước khi sửa; 2 test tài liệu lỗi vì bản zip thiếu `QA/`.

- 26/12/2026: chuẩn hóa `WeekTable.css` theo design system (`var(--font-sans)`, `var(--space-xs)`/`var(--space-sm)`, `tabular-nums`, nền `--c-panel`/`--c-panel-soft`) và sửa `days[days.length - 1]` trong `WeekTable.tsx` khi ẩn cuối tuần. Chưa chạy Playwright cho bố cục bảng mới.

- 22–24/12/2026: sửa 14 lỗi của đợt kiểm tra độ hoàn thiện (mất dữ liệu, yêu cầu Must, lỗi còn lại); chi tiết ở [CHANGELOG](CHANGELOG.md). Chưa thử với Google Calendar và Drive thật.
- 25/12/2026 (G13 GitHub Pages): thư mục `d:\Downloads\lichviet` chưa phải git repo và không có `gh` CLI/remote. Đã thêm `.github/workflows/pages.yml` để deploy `dist/` lên GitHub Pages; đã chạy `npm run build`, `npm test` (23 file, 141 đạt / 3 expected fail), `npm ci --dry-run` và kiểm thử Playwright trên đường dẫn con `/lichviet/` (390×844): tạo PIN, tạo sự kiện, đóng/mở tab lại vẫn còn sự kiện, reload offline thành công, 0 request ra ngoài, 0 lỗi console/404. Còn chờ chủ dự án tạo repo GitHub, đẩy mã, bật Settings → Pages (GitHub Actions) và tự kiểm trên điện thoại thật.

- Ngày 19/12/2026 chủ dự án chốt hướng: dùng trên Android và Windows, cần offline, có thể mở cho người khác sau. Làm PWA offline trước, rồi đồng bộ Drive `appDataFolder` (ADR 007, 008; G14). Câu hỏi còn mở (nhắc khi app đóng, số phận Google sync, quyền Drive, dấu xóa) nằm ở TODO.
- Ngày 22/12/2026: PWA offline đã được xác minh trên Chromium bằng `npm run test:e2e -- tests/e2e/offline.spec.ts --retries=0` (1/1); cài thật Android/Windows vẫn chưa test.

- Hoàn thiện các hạng mục G11 còn thiếu (E2E, responsive, accessibility, hiệu năng) và cập nhật tài liệu cùng mã nguồn trong từng thay đổi.
- G12 đã bắt đầu với Client ID local, adapter kéo/đẩy và đồng bộ định kỳ 15 phút khi phiên token còn hiệu lực; chưa test tài khoản Google thật.
- Ngày 21/12/2026: cài `@playwright/test`, thêm `playwright.config.ts` và `tests/e2e/offline.spec.ts`; trong QA vòng này `npm run test:e2e` khởi động Chromium nhưng bị treo trước assertion cuối, nên không ghi là đạt. Chưa kiểm Android/Windows thật hoặc trình duyệt khác.
- Ngày 21/12/2026: triển khai G14 phần tombstone, merge và Drive adapter foundation:
  - `DATABASE_VERSION` 2, store `tombstones` riêng trong IndexedDB migration v1→v2 (không bịa tombstone cho dữ liệu cũ).
  - `permanentDelete`/`purgeExpired` tạo tombstone + xóa payload trong cùng transaction; `restore` xóa tombstone trong cùng transaction.
  - `src/domain/syncTypes.ts`: `SyncSnapshot` cho Drive sync, không chứa PIN/token/Google linkage fields.
  - `src/domain/merge.ts`: `mergeRecord`/`mergeSnapshots` logic thuần, `updatedAt` lớn hơn thắng, bằng nhau thì xóa/tombstone thắng.
  - `src/data/driveSync.ts`: sanitize/rehydrate/validateSnapshot, `syncDrive` coordinator (tạo local → pull remote → merge → ghi repo → pull lại → push, retry giới hạn).
  - `src/data/driveAdapter.ts`: Drive v3 adapter `files.list` (spaces=appDataFolder), `files.get` (alt=media), multipart upload/PATCH.
  - `src/lib/googleAuth.ts`: thêm scope `drive.appdata`.
  - Test: merge (18), driveSync (11), driveAdapter (9). Tổng 78 test đạt.
  - Build, unit test và design:lint có kết quả; test:e2e không được coi là đạt nếu không có assertion hoàn tất.

- Lượt kiểm tra QA gần nhất ngày 21/12/2026: `npm run build` đạt; `npx vitest run` đạt 17 file, 88 test đạt và 4 expected fail (92 tổng); `npm run test:tz` cho cùng kết quả ở `Asia/Ho_Chi_Minh` và `UTC`; `npm run test:qa` 25/25 đạt. `npm run test:e2e` là `BLOCKED/NOT TESTED` vì thiếu Chromium executable và CDN DNS lỗi.
- Ngày 19/12/2026: tách luồng tạo mới (mở dialog form) và click item (mở Detail Panel / Drawer ngay tại chỗ, không chuyển trang) cho Lịch, Công việc, Đếm ngược và TopHeader; bỏ hiển thị giờ khỏi item trong lịch tháng; thêm viền màu cho lịch nhỏ trên sidebar; nâng cấp Sidebar desktop thành Collapsible Mini Sidebar (288px mở rộng / 64px thu gọn dải icon) và bỏ nút Menu trùng trên TopHeader ở desktop. Đã chạy `npm run build`, `npm test` (10 file/40 test đạt) và `npm run design:lint` (0 lỗi).
- Ngày 19/12/2026 (sau báo cáo UI Score): đã sửa 2 blocker `C2` (token `hairline-control`) và `L1` (lớp `icon-btn`, control chính 44 px trên cảm ứng), cùng `L4`/`T4`/`Mo1`/`C4`. Đo runtime bằng Playwright sau PIN ở 375/768/1280 px, sáng/tối: 0 control `< 24 px`, 0 control `< 44 px` ở thiết bị cảm ứng, không tràn ngang, viền ô nhập `>= 3:1`, tối đa 6 cỡ chữ. Còn mở: transition `width` của Sidebar desktop (cần reflow nội dung), `T2` (độ dài dòng ghi chú), `C3` (grayscale), `Mo6` (trace 60 fps), E2E tạo/sửa/xóa.

- Ngày 21/12/2026 (đính chính và thiết lập SQA/QC): dòng "npm run build đạt" ở trên **không đúng** với bản zip nhận được: `tsc -b` báo 7 lỗi kiểu trong `src/data/driveSync.test.ts` (nay đã sửa trong file test; tại thời điểm đó build và `npm test` 13 file/80 test ở cả `TZ=Asia/Ho_Chi_Minh` và `TZ=UTC` đã chạy lại; lần E2E hiện tại bị treo trước assertion cuối). Đồng bộ Drive mới có lõi merge/adapter/coordinator và test đơn vị; **chưa có giao diện hoặc hook nào gọi `syncDrive`**.
- Ngày 21/12/2026: thêm bộ SQA/QC tự chạy trong `QA/` (xem [QA/README.md](QA/README.md)): `npm run qa:auto` chạy 13 phase, dừng ở cổng duyệt sửa lỗi (`npm run qa:approve`). Cơ chế đã được thử bằng agent giả; vòng tương tác hiện tại đã chạy thật Phase 01–11. Nghi vấn lỗi đã biết ở `QA/00-KNOWN-LEADS.md`, trong đó L-01 đã tái hiện (`src/lib/rrule.regression.test.ts`).
- Ngày 21/12/2026 — QA vòng tương tác đã chạy thật Phase 01–11, mọi `qa:complete` tương ứng đạt; đã tạo báo cáo baseline/audit, regression tests và final quality report. Tracker có 18 finding: 2 High, 11 Medium, 5 Low; 4 NeedsDecision; 4 release blockers (QA-002/006/010/011). Phase 10 kết luận `VERDICT: REJECTED`; `qa:next` dừng ở cổng Phase 12 chờ chủ dự án duyệt, không tự approve. Coverage provider, component/IndexedDB harness, browser/device matrix, real OAuth/Drive và E2E runtime vẫn chưa có bằng chứng.
- Ngày 21/12/2026 — Phase 12 sửa QA-002/006/010/011; Phase 13 chạy targeted challenge và xác minh độc lập, chuyển cả bốn sang `Verified`. QA-016 có source remediation nhưng vẫn Open vì không có browser evidence; QA-012/015 và NeedsDecision còn mở. Quyết định cuối là `NO RELEASE`: build/unit/data harness đạt, nhưng browser/device/E2E/real Drive và một số recovery/security surfaces vẫn NOT TESTED hoặc BLOCKED.
- Ngày 21/12/2026 — thêm visual E2E Playwright cho 5 viewport với fixture IndexedDB/PIN/Drive mock cố định; config khóa auto-update snapshot (`updateSnapshots: "none"`), actual screenshot được giữ trong `test-results/`, baseline chỉ cập nhật sau owner approval bằng Docker image `v1.66.1-noble`. Local Chromium: drawer focus/trap/Esc/restore 3/3 PASS, overflow 5/5 PASS; QA-016 chuyển Verified. Touch target assertion FAIL tại mobile 320/375/768 (nút ngày 26–28 px), ghi QA-020 Open. Bộ 72 test: 9 PASS, 63 FAIL (60 baseline chưa duyệt, 3 touch target); 60 actual ảnh giữ lại. Docker daemon local chưa khả dụng; không chạy image. NO RELEASE vẫn giữ nguyên.

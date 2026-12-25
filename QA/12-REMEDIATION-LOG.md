# Remediation Log

> **Cập nhật:** 21/12/2026 · **Phase:** 12 · **Chế độ:** REMEDIATION

## Phạm vi và giới hạn

Chủ dự án đã duyệt QA-002, QA-006, QA-010 và QA-011 bằng `npm run qa:approve -- --ids QA-002 QA-006 QA-010 QA-011`. Không sửa các mục NeedsDecision QA-003/005/013/014. Repo không có `.git` (`git status` trả `fatal: not a git repository`), nên không thể tạo bốn commit riêng; các file thay đổi và lệnh xác minh được ghi rõ dưới đây.

## QA-010 — Fixed

- **Nguyên nhân:** `importSnapshot` gọi `repository.put` vô điều kiện, không so `updatedAt` với payload/tombstone cục bộ.
- **Thay đổi:** `src/data/backup.ts` chỉ nhập khi bản backup mới hơn, giữ PIN local, không làm sống lại tombstone mới hơn; backup v1 mới xuất/đọc tombstone tùy chọn để vẫn tương thích file cũ.
- **Tests:** gỡ `.fails` tại `src/data/data-integrity.regression.test.ts`; thêm case tombstone mới hơn chặn bản ghi sống cũ. Targeted test và full suite đều pass case QA-010.
- **Verification:** `npm run typecheck && npm run build && npm test && npm run test:tz && npm run test:qa` đạt; full suite 17 files, 86 passed, 4 expected fail.
- **Remaining risk:** semantic merge của backup không có transaction batch riêng; IndexedDB từng `put` vẫn có thể lỗi giữa import, chưa nằm trong QA-010.

## QA-011 — Fixed

- **Nguyên nhân:** `applyMergedSnapshot` ghi tombstone và payload qua nhiều transaction độc lập.
- **Thay đổi:** thêm `RepositorySyncChanges` và `Repository.applySyncChanges`; `IndexedDbRepository` ghi toàn bộ entity/tombstone trong một readwrite transaction, abort khi lỗi; `driveSync.ts` chuẩn bị metadata trước rồi commit một batch.
- **Tests:** gỡ `.fails` tại `src/data/data-integrity.regression.test.ts`; test inject lỗi ở store `events` và xác nhận calendar không còn sau rollback boundary.
- **Verification:** targeted QA-011 pass; full typecheck/build/unit/two-TZ/QA harness đạt như trên.
- **Remaining risk:** transaction thật cần xác minh trên browser/profile IndexedDB và các lỗi quota/blocked vẫn NOT TESTED.

## QA-006 — Fixed

- **Nguyên nhân:** `vite.config.ts` và `index.html` tham chiếu PNG không có trong `public/`; regression test cũ còn phụ thuộc `dist/manifest.webmanifest`.
- **Thay đổi:** thêm `public/icon-192.svg`, `icon-512.svg`, `icon-maskable-512.svg`; manifest/HTML/includeAssets dùng đúng SVG; regression test đọc trực tiếp `index.html` và `vite.config.ts`, không đọc `dist`.
- **Tests:** gỡ `.fails`; `src/lib/pwa-assets.regression.test.ts` pass thật.
- **Verification:** full build sinh manifest với 25 precache entries; full typecheck/unit/two-TZ/QA harness đạt.
- **Remaining risk:** cài đặt/offline runtime và viewport vẫn NOT TESTED vì Playwright thiếu Chromium.
- QA-019 được xử lý cùng thay đổi này: regression test không còn đọc `dist`; Phase 13 xác minh pass từ source trên workspace hiện tại.

## QA-002 — Fixed

- **Nguyên nhân:** `syncDrive` chỉ có foundation, không có caller UI/lifecycle.
- **Thay đổi:** `useGoogleIntegration` gọi Drive sync thủ công và theo lifecycle app-open/chu kỳ 15 phút khi đã có token; không tự mở OAuth ở auto-sync, chặn offline, giữ state `syncing/success/error/lastSyncAt`; `SettingsWorkspace` thêm nút “Đồng bộ” và live status. ADR 007 ghi rõ lựa chọn an toàn OD-01–OD-04: kênh Drive độc lập, app-open-only, 15 phút, offline giữ local.
- **Tests:** thêm `src/data/driveSync.integration.test.ts` cho pull empty appDataFolder → apply merged → upload; test pass. Full suite và build pass.
- **Verification:** `npm run typecheck && npm run build && npm test && npm run test:tz && npm run test:qa` đạt; real Google/Drive account vẫn NOT TESTED.
- **Remaining risk:** upload retry QA-015 và stale retry QA-012 chưa được duyệt/sửa; concurrency Drive và OAuth thật chưa kiểm chứng.

## QA-016 và E2E theo yêu cầu bổ sung

- Đã triển khai source contract trong `src/components/Sidebar.tsx`: focus vào nút đóng, Tab trap, Esc, restore focus, `role=dialog`, `aria-modal` trên mobile.
- QA-016 không nằm trong danh sách approvals của Phase 12, và chưa có component/browser test pass; tracker giữ `Open`, không đánh dấu Fixed.
- `npm run test:e2e` đã chạy thật nhưng Playwright dừng trước assertion vì thiếu `chrome-headless-shell.exe`. `npx playwright install chromium` cũng BLOCKED với `ENOTFOUND cdn.playwright.dev`.
- Do đó các luồng event CRUD, chuyển view, offline reload, backup/restore, drawer và viewport 320/375/768/1024/1440 đều **NOT TESTED**; không có screenshot PASS.

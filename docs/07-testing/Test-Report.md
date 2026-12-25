# Báo cáo kiểm thử

> **Cập nhật:** 22/12/2026 · **Liên quan:** [Test Plan](Test-Plan.md) · [TODO](../01-project/TODO.md)

> **Ghi chú:** Các kết quả lịch sử bên dưới thuộc prototype PHP/MySQL cũ. Không dùng chúng làm bằng chứng cho mã local-first hiện tại; kết quả G1–G11 sẽ được ghi bằng các lệnh chạy thực tế sau khi hoàn thiện.

Chỉ ghi điều **đã chạy thật**. Mọi thứ không có ở đây là chưa thực hiện. Kế hoạch: [Test-Plan](Test-Plan.md).

## Lần chạy 22/12/2026 — xác minh build và PWA

Môi trường: Windows, Node hiện có trong repo.

| Kiểm tra | Kết quả |
|---|---|
| `npm run build` | **PASS** — TSC/Vite production build; PWA sinh 25 precache entries |
| `npm test` | **PASS** — 17 file, 88 đạt, 4 expected-fail, 92 tổng |
| `npm run test:qa` | **PASS** — 25/25 |
| `npm run design:lint` | **PASS command** — 0 error; 31 warning orphaned token |
| `npm run test:e2e -- tests/e2e/offline.spec.ts --retries=0` | **PASS** — 1/1, Chromium offline reload/PIN lock và unlock |

Google OAuth/Drive thật, Android/Windows thật, Edge/Firefox/Safari, visual baseline sau duyệt và Lighthouse vẫn chưa chạy đạt.

## Lần chạy 21/12/2026 — Phase 12–13 remediation/final verification

Môi trường: Windows sandbox, Node/npm hiện có trong repo. Chỉ ghi lệnh đã chạy thật.

| Kiểm tra | Kết quả |
|---|---|
| `npx tsc -b` | **PASS** |
| `npm run build` | **PASS** — 2.280 modules, PWA precache 25 entries |
| `npx vitest run` | **PASS command** — 17 file, 88 passed, 4 expected fail, 92 total |
| `npm run test:tz` | **PASS command** — cùng 17 file/88 passed/4 expected fail ở `Asia/Ho_Chi_Minh` và `UTC` |
| QA-010/QA-011 targeted + challenge tests | **PASS** — backup version/tombstone conflict và atomic batch failure/success |
| QA-006 asset regression | **PASS** — đọc `index.html`/`vite.config.ts`/`public`, không phụ thuộc `dist` |
| QA-002 Drive integration | **PASS mocked** — pull empty appDataFolder → apply → upload; real account **NOT TESTED** |
| `npm run test:qa` | **PASS** — 25/25 QA harness tests |
| `npm run test:e2e` | **BLOCKED/NOT TESTED** — thiếu `chrome-headless-shell.exe` trước assertion |
| `npx playwright install chromium` | **BLOCKED** — `ENOTFOUND cdn.playwright.dev` |

Các test `it.fails` còn lại chỉ là L-01, QA-005, QA-012 và QA-015; không có `it.skip`, `it.todo`, `describe.skip` hoặc `xit`. Không có screenshot/viewport PASS vì không có Chromium.

## Lần chạy 21/12/2026 — thiết lập bộ SQA/QC

Môi trường: Linux sandbox, Node 22.23, npm 10.9. Chỉ ghi lệnh đã chạy thật.

| Kiểm tra | Kết quả |
|---|---|
| `npx tsc -b` trên bản zip nhận được | **Lỗi** — 7 lỗi TS2345/TS2790 trong `src/data/driveSync.test.ts`, nên `npm run build` đỏ |
| `npx tsc -b`, `npm run build` sau khi sửa kiểu trong file test | Đạt |
| `npm test` ở `TZ=Asia/Ho_Chi_Minh` và `TZ=UTC` | Đạt — 14 file, 80 test (gồm 1 test `it.fails` tái hiện lỗi L-01 và 1 đối chứng) |
| `npm run test:qa` (bộ điều phối QA) | Đạt — 25 test; 5 lần phá cố ý (mutation) đều bị test bắt |
| `npm run test:e2e` | Kết quả lịch sử của lần setup; lần xác minh Phase 12–13 hiện tại bị BLOCKED vì thiếu Chromium (xem mục mới nhất bên trên) |
| Mô phỏng toàn vòng `qa:auto` bằng agent giả, có chạy thật `tsc`, `vitest`, `build` | Đạt: chặn sửa trộm code ở Audit, thử lại, dừng ở cổng duyệt, nghiệm thu. Chưa chạy với Codex/Claude thật |

Bug đã tái hiện: sự kiện lặp hằng ngày không kết thúc bắt đầu 01/01/2024 hiện 0 lần trong tháng 12/2026 (kỳ vọng 31). Xem `QA/00-KNOWN-LEADS.md` L-01.
Chưa thực hiện: audit 10 vai trò (`QA/`), Android/Windows thật, trình duyệt khác Chromium, Google/Drive thật.

## Lần chạy 18/12/2026 — local-first G1–G11

| Kiểm tra | Kết quả |
|---|---|
| `npm run tokens` | Đạt — sinh lại `src/styles/tokens.css` |
| `npm run design:lint` | Đạt, 0 lỗi; còn 28 cảnh báo `orphaned-tokens` |
| `npm run build` | Đạt — TypeScript strict và Vite production build thành công |
| `npm test` | Đạt — 6 file, 12 test |
| Browser smoke Chromium | Đạt — tạo PIN, mở Event dialog, `aria-labelledby`, Esc đóng, Google G12 bị vô hiệu hóa |
| Responsive screenshot | Đã kiểm tra 1440 px và 390 px; chưa chạy đầy đủ ma trận trình duyệt |

Các kết quả này không bao gồm OAuth/Google sync (G12) và không thay thế E2E/accessibility audit trên Chrome, Edge, Firefox, Safari thật.

## Lần chạy 14/12/2026 — bản zip mới của chủ dự án

Môi trường: Linux, Node 22, npm 10, PHP 8.3 (chỉ để kiểm cú pháp). Cài mới bằng `npm install`.

| Kiểm tra | Kết quả |
|---|---|
| `npm run tokens` | Đạt — `tokens.css` sinh ra trùng bản hiện có |
| `npm run design:lint` | 0 lỗi, 28 cảnh báo (`orphaned-tokens`) |
| `npm run build` | **Lỗi** — `src/lib/store.ts` dòng 125: `TS2345`, kiểu `{…deletedAt}` không gán được cho `TrashedEvent[]` (trường `id` có thể `undefined`) |
| `npx vitest run` | **33 đạt, 4 lỗi** (3 file) |
| Kiểm cú pháp PHP (`php -l`) | Đạt, toàn bộ file trong `backend/` |
| Chạy thử `GET /health` bằng `php -S` | **Lỗi 500** — `backend/api/v1/index.php` nạp `lib/Bootstrap.php` theo đường dẫn `../../../lib/`, không tồn tại trong bố cục thư mục của zip (có thể bố cục triển khai khác, chưa kiểm tra thêm) |

4 test lỗi:

1. `logic.test.ts` — **LG-02:** Task chỉ có ngày hạn 10/12, đúng 11/12 00:00:00 phải là quá hạn nhưng mã trả "chưa quá hạn". Nguyên nhân: `getTaskStatus` đổi sang `<` cho mọi Task; Task chỉ có ngày phải dùng `≥` mốc 00:00 ngày kế tiếp, chỉ Task có giờ mới dùng `>`.
2. `store.trash.test.tsx` — 2 test (StrictMode và không StrictMode): số Task vào Thùng rác bằng 0. Chưa điều tra nguyên nhân (nghi do cách giả lập `localStorage` trong test).
3. `docs/07-testing/evidence/strict-mode-trash.test.tsx` — lỗi trong chính file test (`Cannot set property document of [object Window] which has only a getter`).

## Lần chạy 13/12/2026 — bản trước khi chủ dự án sửa

| Kiểm tra | Kết quả |
|---|---|
| `npm run build` | Đạt |
| Kiểm tra logic (34 ca, `TZ=Asia/Ho_Chi_Minh`) | 33 đạt, 1 lỗi (ranh giới quá hạn — nay đã được sửa một phần) |
| Schema (tĩnh, sqlglot) | Đạt: 10 bảng, 2 view, 9 khóa ngoại. **Chưa chạy trên MySQL/MariaDB thật** |
| Xóa vào Thùng rác dưới StrictMode | Lỗi xác nhận: Event vào 2 bản, Task cha + 3 con thành 8 bản (chỉ chế độ dev) |
| Tương phản màu (tính từ token) | Đạt trừ `ink-subtle` trên `surface` (4,17:1) |
| Tài liệu | Mỗi story có FR, mỗi FR/NFR có test case |

## Chưa thực hiện

Kiểm thử trên trình duyệt (E2E, responsive, bàn phím, đọc màn hình) · chạy `schema.sql` trên CSDL thật · gọi thử API (`curl`/HTTP) · đồng bộ Google, OAuth · hiệu năng và tải · thử trên InfinityFree thật · rà soát toàn bộ chuỗi tiếng Việt.

Không có ca nào trong 127 test case được chạy như một test case chính thức; các kiểm tra trên chỉ bao phủ một phần.

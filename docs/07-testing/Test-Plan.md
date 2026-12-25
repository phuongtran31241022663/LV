# Kế hoạch kiểm thử

> **Cập nhật:** 22/12/2026 · **Liên quan:** [Test Cases](Test-Cases.md) · [Test Report](Test-Report.md)

> **Phạm vi hiện tại:** G1–G14 kiểm thử ứng dụng React/Vite/TypeScript và IndexedDB qua `Repository`. PHP/MySQL/InfinityFree là di sản, không thuộc kiểm thử phát hành v1.

Cách kiểm thử LichViet. Ca kiểm thử: [Test-Cases](Test-Cases.md). Kết quả đã chạy: [Test-Report](Test-Report.md).

## 1. Các cấp

| Cấp | Đối tượng | Công cụ |
|---|---|---|
| Unit | Hàm thuần trong `lib/`, `shared/` (trạng thái Task, đếm ngược, ngày, chia làn) | Vitest |
| Hook/Component | Store, form | Vitest + Testing Library |
| Giao diện (E2E) | Luồng người dùng trên trình duyệt thật | Playwright (đề xuất) |
| Kho dữ liệu | `IndexedDbRepository` và migration | Vitest/mock và IndexedDB trình duyệt |
| API | Không có API nội bộ trong v1 | Không áp dụng; Google APIs ở G12/G14 |
| Tích hợp Google | Đồng bộ hai chiều, `410`/`412`, phân trang | Tài khoản Google thử riêng |
| Thủ công | Trực quan, truy cập, hosting | Danh sách kiểm |

## 2. Ưu tiên theo rủi ro

1. **Đồng bộ Google** làm mất hoặc nhân đôi dữ liệu (cao).
2. **Mất dữ liệu cục bộ:** giao dịch IndexedDB, xóa mềm và khôi phục (cao).
3. **Chuỗi lặp** và sửa theo phạm vi: ca biên `COUNT`, `UNTIL`, múi giờ.
4. **Ranh giới thời gian:** quá hạn, nửa đêm, giờ VN. Chạy test với `TZ=Asia/Ho_Chi_Minh` và một lần với `TZ=UTC`.
5. **Toàn vẹn Task** (cha/con, xóa mềm) và mất dữ liệu `localStorage` khi đổi hình dạng dữ liệu.

Chạy ca **P1** trước. Ca mô tả hành vi đích mà chưa làm thì kết quả "không đạt" là bình thường, không phải lỗi mới.

## 3. Môi trường

- Local: Node 22, `npm install`, Chromium.
- Browser: Chromium hiện tại; ma trận Chrome/Edge/Firefox/Safari cần chạy riêng.
- Staging: một tài khoản Google thử + hai thiết bị Android/Windows cho PWA/Drive.
- Dữ liệu: fixture IndexedDB/PIN cố định cho visual; không dùng dữ liệu cá nhân.

## 4. Tiêu chí xong *(đề xuất, chưa duyệt)*

- Mọi ca P1 của giai đoạn đã chạy, ≥ 90% đạt, phần còn lại có ghi nhận và chủ dự án chấp nhận.
- `npm run build` và `design:lint` không lỗi; test xanh.
- Test-Report cập nhật kết quả thật.

## 5. Khuyết điểm

Lỗi đã biết ghi ở [TODO.md](../01-project/TODO.md). Lỗi nào sửa xong phải có test hồi quy.

## 6. Cách chạy

```bash
npm run build
npm test
npm run test:tz
npm run test:qa
npm run tokens && npm run design:lint
npm run test:e2e -- tests/e2e/offline.spec.ts --retries=0
```

Thư mục `docs/07-testing/evidence/` chứa các kiểm tra rời: `logic-checks.ts` (34 kiểm tra logic), `schema-static-check.py`, `strict-mode-trash.test.tsx`.

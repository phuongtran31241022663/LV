# Missed Issues and Review Corrections

> **Cập nhật:** 21/12/2026 · **Phase:** 10 · **Chế độ:** AUDIT

## 1. Finding mới từ adversarial review

### QA-019 — Regression test PWA phụ thuộc artifact build

- **Evidence:** `src/lib/pwa-assets.regression.test.ts:8` đọc `dist/manifest.webmanifest`, trong khi `npm test` chỉ chạy Vitest và không có bước build trước đó.
- **Challenge:** trên checkout sạch hoặc sau khi `dist` bị xóa, test có thể ném lỗi `ENOENT`; vì test nằm trong `it.fails`, lỗi setup có thể được tính là expected fail thay vì phân biệt asset thiếu với manifest không tồn tại.
- **Impact:** regression signal cho QA-006 không độc lập với trạng thái build và có thể false green.
- **Status:** Open, Low, không phải business-logic change.
- **Recommended verification:** đọc source manifest từ fixture/config ổn định hoặc thêm precondition kiểm tra artifact và assert lỗi setup riêng; sau đó chạy test trên workspace sạch.

## 2. Claims bị hạ mức

| Claim dễ hiểu quá mạnh | Điều chỉnh độc lập |
|---|---|
| Build PASS nghĩa PWA/offline PASS | Chỉ chứng minh compiler/bundler/service worker generation; runtime offline và icon URL vẫn QA-006 / NOT TESTED. |
| 81 passed nghĩa functional pass | Có 7 expected fail và nhiều UI/E2E NOT TESTED; chỉ unit/data harness đạt. |
| Static accessibility positives nghĩa WCAG pass | Chỉ là static inventory; screen reader, contrast, focus runtime, text scaling NOT TESTED; QA-016 mở. |
| Không có security vulnerability | Dependency audit, real OAuth, CSP/headers, profile extraction và multi-tab chưa chạy; QA-013/014 còn cần quyết định. |
| Coverage gap chỉ là thông tin | Không có số line/branch coverage và không có component/IndexedDB harness; QA-017/018 là quality gaps mở. |

## 3. False-positive review

- **QA-005:** không đóng như bug sản phẩm vì SRS/owner semantics COUNT+EXDATE chưa chốt; giữ NeedsDecision là đúng.
- **QA-008/009:** đây là configuration/maintainability debt có evidence tĩnh, không nâng severity thành runtime failure.
- **QA-013:** PIN limitation là boundary của threat model đã nêu, không kết luận lỗ hổng Critical.
- **QA-019:** là test-harness weakness, không phải khẳng định icon đã có hoặc sản phẩm đã lỗi thêm ngoài QA-006.

## 4. Evidence still missing

Các khoảng trống không được biến thành finding mới vì đã có owner/ID phù hợp: browser/device matrix và E2E (QA-016, QA-018 cùng reports Phase 07–08), IndexedDB migration/quota/concurrency (QA-018), real OAuth/Drive (QA-002/013 và reports Phase 06–07), coverage (QA-017). Chúng phải tiếp tục là rủi ro ở final gate.

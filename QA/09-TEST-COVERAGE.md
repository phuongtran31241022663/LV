# Test Coverage Report

> **Cập nhật:** 21/12/2026 · **Phase:** 09 · **Chế độ:** AUDIT

## 1. Execution baseline

| Command | Result |
|---|---|
| `npm test` | **PASS** — 16 files; 81 passed, 7 expected fail; 88 total |
| `npx vitest run --reporter=verbose` | **PASS** — các test được discovery và assertion thực thi; exit 0 |
| `npm run typecheck` | **PASS** — `tsc -b`, exit 0 |
| `npm run test:tz` | **PASS** — cả `Asia/Ho_Chi_Minh` và `UTC`: 16 files; 81 passed, 7 expected fail |
| `npx vitest run --coverage` | **NOT TESTED** — thiếu `@vitest/coverage-v8`, exit 1 |
| `npm install --save-dev @vitest/coverage-v8@^5.1.2` | **BLOCKED** — DNS `registry.npmjs.org` không phân giải được |

## 2. Test inventory

| Nhóm | Files/chức năng | Kết quả |
|---|---|---|
| Domain | merge, validation | Có test assertion nghiệp vụ; PASS |
| Date/business | recurrence, tasks, countdown, activity | Có test assertion nghiệp vụ; PASS với expected fail đã ghi |
| Security/session | Google auth/fetch, PIN lockout | Có test retry, token memory, lockout; PASS |
| Data formats | backup, snapshot validation | Có test parse/validation/redaction; PASS |
| Sync adapters | Drive adapter, Drive sync, Google sync | Có HTTP/repository double và regression; PASS execution với known expected fail |
| Data integrity | backup conflict, partial write, retry recovery | Có `data-integrity.regression.test.ts`; 3 expected fail mở |
| UI components | React component/DOM | Không có `*.test.tsx`; NOT TESTED, QA-018 |
| Real IndexedDB | IndexedDB repository/browser database | Không có harness; NOT TESTED, QA-018 |
| E2E | `tests/e2e/offline.spec.ts` | NOT TESTED; Playwright run trước treo |

## 3. Quantitative coverage status

Không có percentage line/branch/function nào được báo cáo. `vitest.config.ts` không cấu hình coverage provider và `node_modules/@vitest/coverage-v8` không tồn tại; lệnh coverage đã được chạy và dừng với lỗi missing dependency. Việc cài provider bị chặn bởi `ENOTFOUND registry.npmjs.org`, nên không được thay bằng ước lượng thủ công. Đây là QA-017.

## 4. Discovery and assertion checks

- `vitest.config.ts` discovery `src/**/*.test.ts` đã bao gồm 16 test files hiện tại.
- Không có test `*.test.tsx`; component layer không nằm trong discovery.
- Static search các mẫu cấm `it.skip`, `it.todo`, `describe.skip`, `xit` không trả về kết quả.
- `npx vitest run --reporter=verbose` liệt kê các assertion cho domain, data, retry, merge, validation và regression; không có empty test hoặc chỉ assertion tồn tại trong inventory đã rà.

## 5. Conclusion

Test suite hiện có là nền tảng unit/data tốt và chạy ổn định qua hai timezone, nhưng chưa đủ bằng chứng cho component, IndexedDB thật, browser E2E hoặc coverage percentage. Không tuyên bố đã bao phủ toàn diện.

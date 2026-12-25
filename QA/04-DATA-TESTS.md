# Data Integrity Test Log

> **Cập nhật:** 21/12/2026 · **Phase:** 04 · **Chế độ:** AUDIT

## Test files and cases

| File | Cases | Mục đích | Kết quả |
|---|---:|---|---|
| `src/data/backup.test.ts` | 2 | JSON malformed/version/empty v1 | PASS |
| `src/data/driveSync.test.ts` | 11 | validate snapshot, sanitize PIN/Google metadata | PASS |
| `src/domain/merge.test.ts` | 18 | LWW, tombstone, conflict invariants | PASS |
| `src/lib/rrule.regression.test.ts` | 3 | L-01 đối chứng + QA-005 COUNT/EXDATE | 1 đối chứng PASS, 2 expected fail |
| `src/data/data-integrity.regression.test.ts` | 5 | backup round-trip/redaction/PIN, QA-010/011/012 | 2 PASS, 3 expected fail |

## Reproduction instructions

### QA-010

1. Tạo fake Repository có Calendar `c1`, `updatedAt=200`.
2. Tạo BackupSnapshot có cùng `c1`, `updatedAt=100`.
3. Gọi `importSnapshot`.
4. Đọc `c1` và so `updatedAt/name` với bản local mới.
5. Kỳ vọng giữ bản local; test hiện expected-fail vì code ghi bản backup.

### QA-011

1. Tạo fake Repository ném lỗi ở `put("events", ...)` nhưng cho `put("calendars", ...)` thành công.
2. Snapshot chứa một Calendar và một Event.
3. Gọi `applyMergedSnapshot`.
4. Kỳ vọng lỗi không để Calendar tồn tại; test hiện expected-fail vì Calendar đã được ghi trước.

### QA-012

1. Mock `fetch`: lần `files.list` đầu ném lỗi mạng.
2. Lần retry trả `files: []`; các lần pull sau cũng trả rỗng; POST tạo file trả 200.
3. Gọi `syncDrive(..., { maxRetries: 2 })`.
4. Kỳ vọng sync hoàn tất và tạo file mới; test hiện expected-fail vì `lastError` cũ còn giữ.

### L-01 / QA-005

1. Event hằng ngày bắt đầu 01/01/2024, không có UNTIL/COUNT.
2. Khai triển khoảng 01–31/12/2026: expected 31, hiện expected-fail.
3. Event COUNT=3, EXDATE occurrence thứ 2: expected theo giả định RFC 2 occurrence, hiện trả 3; cần quyết định QA-005.

## Environment limits

Không có `fake-indexeddb` trong `package.json`, Vitest chạy Node environment (`vitest.config.ts:4-7`), và E2E Chromium đã treo ở Phase 01. Vì vậy không tạo bằng chứng giả cho migration/quota/multi-tab. Các mục này giữ **NOT TESTED** để phase reliability/automation xử lý nếu có môi trường.

## Lệnh xác nhận cuối phase

- `npm test`: **PASS** — 16 file, 81 pass, 6 expected fail, exit code 0.
- `npx tsc -b`: **PASS**.
- `npm run qa:complete -- 04`: sẽ chạy lại `tsc` và `vitest`; chỉ đạt khi deliverable/guard/suite cùng đạt.

# Data Integrity Report

> **Cập nhật:** 21/12/2026 · **Phase:** 04 · **Chế độ:** AUDIT · **Ưu tiên:** P0

## 1. Evidence đã chạy

| Lệnh / test | Kết quả | Trạng thái |
|---|---|---|
| `npx tsc -b` | exit code 0 | PASS |
| `npm test` | 16 file; 81 pass; 6 expected fail; exit code 0 | PASS với repro lỗi chưa sửa |
| `src/data/data-integrity.regression.test.ts` | round-trip, redaction, PIN preservation pass; QA-010/011/012 expected fail | PASS theo quy ước `it.fails` |
| `src/lib/rrule.regression.test.ts` | đối chứng pass; L-01 và QA-005 COUNT+EXDATE expected fail | PASS theo quy ước `it.fails` |
| IndexedDB thật với migration/blocked/quota/multi-tab | Môi trường Vitest là Node, chưa có `fake-indexeddb`; E2E Chromium đã treo ở Phase 01 | NOT TESTED |

## 2. Tóm tắt

Các hàm sanitize/validate/merge có test tốt cho những contract đã viết: snapshot không mang PIN/Google linkage, merge chọn bản mới hơn và tombstone thắng khi timestamp bằng nhau. Backup round-trip và giữ PIN cục bộ đều pass trên repository fake. Tuy nhiên ba lỗi dữ liệu/sync đã được tái hiện bằng test expected-fail:

- QA-010: import backup ghi đè bản ghi cục bộ mới hơn, trái với mô tả “hợp nhất”.
- QA-011: `applyMergedSnapshot` ghi tuần tự; lỗi ở store sau để lại store trước đã thay đổi.
- QA-012: một lỗi tạm thời ở lần pull đầu vẫn bị ném sau khi lần retry thành công nhưng Drive chưa có file.

L-01 và QA-005 cho thấy recurrence cũng có rủi ro dữ liệu hiển thị/đồng bộ, nhưng semantics COUNT/EXDATE vẫn cần chủ dự án chốt theo QA-005.

## 3. Ma trận kiểm tra

| Khu vực | Kịch bản | Kết quả | Evidence |
|---|---|---|---|
| Snapshot validation | JSON không phải object, version sai, thiếu array/id/updatedAt | PASS | `src/data/driveSync.test.ts` |
| Sanitization | Loại PIN, Google account metadata, Google event/task linkage | PASS | `driveSync.test.ts` |
| Merge | LWW, equal timestamp delete wins, tombstone/payload không cùng tồn tại | PASS | `src/domain/merge.test.ts` |
| Backup export/import round-trip | Export calendar → import repository khác → deep equality | PASS | `data-integrity.regression.test.ts` |
| Backup secret boundary | `pinHash`/`pinSalt` export thành null; import giữ PIN destination | PASS | `data-integrity.regression.test.ts` |
| Backup conflict | Local `updatedAt=200`, backup `updatedAt=100` | FAIL — QA-010 | `data-integrity.regression.test.ts` expected fail |
| Sync apply atomicity | Calendar put thành công, Event put injected failure | FAIL — QA-011 | `data-integrity.regression.test.ts` expected fail |
| Sync retry | Lần pull đầu network error, lần sau không có file | FAIL — QA-012 | `data-integrity.regression.test.ts` expected fail |
| RRULE unbounded | Daily 2024 → December 2026 | FAIL — L-01 expected fail | `src/lib/rrule.regression.test.ts` |
| COUNT + EXDATE | COUNT 3, loại occurrence thứ 2 | FAIL/decision — QA-005 expected fail | `src/lib/rrule.regression.test.ts` |
| IndexedDB migration v1→v2 | Existing data preserved, tombstones store created | NOT TESTED | Node không có IndexedDB fake |
| Quota/blocked/crash/multi-tab | Abort/reopen/concurrent tab | NOT TESTED | Cần browser/fault injection |

## 4. Finding chi tiết

### QA-010 — High — backup import ghi đè dữ liệu mới

- **Vị trí:** `src/data/backup.ts:97-126`.
- **Tái hiện:** repository có Calendar `c1`, `updatedAt=200`, tên “Mới hơn”; import backup cùng `id`, `updatedAt=100`, tên “Cũ hơn”; đọc lại `c1`.
- **Kết quả thực tế:** bản cũ được `repository.put` vô điều kiện.
- **Kỳ vọng:** import được mô tả là merge, nên không thay bản ghi mới hơn; cần xét cả tombstone.
- **Hậu quả:** người dùng có thể mất chỉnh sửa mới khi khôi phục file cũ; bản bị xóa có nguy cơ sống lại.
- **Repro:** `src/data/data-integrity.regression.test.ts`, `it.fails("QA-010: ...")`.
- **Trạng thái:** Open; không sửa trong audit.

### QA-011 — Medium — apply sync không atomic

- **Vị trí:** `src/data/driveSync.ts:224-268`.
- **Tái hiện:** snapshot có Calendar rồi Event; fake Repository ghi Calendar thành công và ném lỗi ở Event.
- **Kết quả thực tế:** Calendar vẫn tồn tại sau khi hàm reject.
- **Kỳ vọng:** không để repository ở trạng thái nửa vời sau một lần apply sync, hoặc phải có journal/recovery contract rõ ràng.
- **Hậu quả:** app có thể hiển thị dữ liệu một phần nếu tab đóng/lỗi storage giữa các store.
- **Repro:** `src/data/data-integrity.regression.test.ts`, `it.fails("QA-011: ...")`.
- **Trạng thái:** Open; giải pháp transaction bulk hoặc recovery cần quyết định kỹ thuật.

### QA-012 — Low — stale error sau retry thành công/no remote file

- **Vị trí:** `src/data/driveSync.ts:284-302`.
- **Tái hiện:** lần gọi `files.list` đầu throw network error; lần hai trả `{files:[]}`; `maxRetries=2`.
- **Kết quả thực tế:** `lastError` còn khác null, `remoteSnapshot` vẫn null nên hàm ném lỗi trước khi merge/push.
- **Kỳ vọng:** retry thành công phải xóa lỗi cũ; không có file là trạng thái remote rỗng hợp lệ.
- **Hậu quả:** sync thất bại giả và người dùng không thể tạo file mới sau một lỗi mạng tạm thời.
- **Repro:** `src/data/data-integrity.regression.test.ts`, `it.fails("QA-012: ...")`.
- **Trạng thái:** Open; chưa sửa trong audit.

## 5. Các lead đã kiểm tra

| Lead | Kết quả |
|---|---|
| L-01 | Tái hiện; expected-fail daily unbounded bắt đầu 2024 không hiện Dec 2026. Đã có đối chứng 2026-12 đủ 31 occurrence |
| L-02 | Tái hiện/expected-fail dưới giả định RFC: COUNT=3 + EXDATE occurrence thứ 2 vẫn trả 3 occurrence; cần quyết định QA-005 |
| L-03 | Tái hiện thành QA-010 |
| L-04 | Tái hiện thành QA-011 ở mức partial apply |
| L-05 | Tái hiện thành QA-012 |
| L-06 | Chưa chạy hai client/Drive thật; giữ `NOT TESTED` cho duplicate file/concurrency |
| L-07 | Chưa benchmark dữ liệu lớn; kết quả correctness hiện có trong merge suite |

## 6. Giới hạn và điều kiện phục hồi

- Không thử trên dữ liệu người dùng thật.
- Chưa có `fake-indexeddb`, nên không tuyên bố migration/transaction IndexedDB đã pass; cần Phase 07/09 hoặc môi trường browser chạy được.
- Các test fake Repository chứng minh logic điều phối nhưng không thay thế durability/atomicity của IndexedDB.
- QA-010 là release blocker ở mức High; QA-011/012 cần xử lý hoặc đánh giá rủi ro trước final gate.

## 7. Definition of Done

- Luồng snapshot/merge/backup cốt lõi đã chạy: **PASS** — test suite và bảng ma trận.
- Round-trip và secret boundary có bằng chứng: **PASS**.
- Bug có test tái hiện: **PASS** — QA-010/011/012 và L-01/QA-005 expected-fail.
- Không có Critical bị che: **PASS** — chưa phát hiện Critical; High QA-010 đã ghi tracker.
- IndexedDB thật, quota, crash, multi-tab: **NOT TESTED**.

# IndexedDB & Repository Report

> **Cập nhật:** 21/12/2026 · **Phase:** 04 · **Chế độ:** AUDIT

## Static review

- `src/data/IndexedDbRepository.ts:5` đặt `DATABASE_VERSION = 2`; `openDatabase` tạo sáu store v1 và thêm `tombstones` ở migration v1→v2.
- `src/data/Repository.ts` giữ contract typed cho `get/list/put/softDelete/restore/permanentDelete/purgeExpired` và tombstone methods.
- `list` mặc định lọc `deletedAt !== null`; `includeDeleted` trả cả payload đã xóa mềm.
- `softDelete` và `restore` dùng transaction readwrite; `restore` xóa tombstone cùng transaction khi store tồn tại.
- `permanentDelete` và `purgeExpired` ghi tombstone rồi xóa payload trong transaction readwrite.
- `RepositoryProvider.tsx:16-20` mở repo, purge rác quá 90 ngày và đóng kết nối khi unmount.

## Test coverage and status

| Concern | Kết quả | Evidence/giới hạn |
|---|---|---|
| CRUD contract | NOT TESTED trên IndexedDB thật | Vitest không có `fake-indexeddb`; fake Repository chỉ kiểm tra sync/backup |
| Soft delete visibility | NOT TESTED runtime | Static behavior đã đọc |
| Restore + tombstone | NOT TESTED runtime | Code có cùng transaction theo review |
| Permanent delete | NOT TESTED runtime | Chưa có test browser cho tombstone store |
| Purge exactly before 90 days | NOT TESTED | Cần fake clock + IDB |
| v1→v2 migration/data preservation | NOT TESTED | Không có database fixture/browser test |
| Quota exceeded | NOT TESTED | Không được giả lập trong Node |
| `indexedDB` unavailable | NOT TESTED | Nhánh `typeof indexedDB === "undefined"` có ở `IndexedDbRepository.ts:39` nhưng chưa có test |
| blocked/multi-tab | NOT TESTED | Cần hai context/browser |
| partial write during Drive apply | FAIL — QA-011 | Fake Repository chứng minh apply tuần tự để lại Calendar khi Event write lỗi |

## Transaction observations

Các method CRUD đơn lẻ có transaction riêng và chờ `transactionDone`. Tuy nhiên `applyMergedSnapshot` gọi nhiều method Repository nối tiếp; contract hiện tại không có bulk transaction, nên sync snapshot không có atomic boundary. Đây là QA-011, không được coi là lỗi đã sửa chỉ vì mỗi `put` đơn lẻ có transaction.

`purgeExpired` chạy các `getAll` trong một transaction rồi put tombstone/delete payload; static review chưa chứng minh hành vi khi một request lỗi hoặc transaction inactive. Cần fault injection trong browser.

## Migration concerns

Migration v1→v2 không tạo tombstone cho record đã bị xóa trước migration — ADR 007 ghi đây là giới hạn đã chấp nhận. Vì vậy, một máy cũ có thể mang lại record không có dấu xóa sau sync; đây là risk/documented decision, không thêm finding mới trong phase này.

## Kết luận

- Schema/version/transaction intent: **PASS** bằng static review.
- CRUD, migration, quota, blocked, multi-tab và crash recovery thật: **NOT TESTED**.
- Sync apply atomicity: **FAIL — QA-011** theo repro fake.
- Không có bằng chứng để tuyên bố “dữ liệu an toàn” ở browser runtime; Phase 07/09 cần bổ sung công cụ/môi trường.

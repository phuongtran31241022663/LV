# Test Strategy

> **Cập nhật:** 21/12/2026 · **Phase:** 09 · **Chế độ:** AUDIT

## 1. Mục tiêu và phạm vi

Ưu tiên xác minh logic domain, biến đổi dữ liệu, các nhánh retry/sync, backup/restore và các lỗi đã được tái hiện. Không sửa business logic trong phase Audit này.

| Tầng | Cách kiểm tra hiện có | Trạng thái |
|---|---|---|
| Unit/domain | Vitest chạy trực tiếp các module `domain/` và `lib/` | PASS |
| Data/integration giả lập | Backup, Drive adapter/sync, Google sync dùng repository/fetch test double | PASS cho kịch bản giả lập |
| IndexedDB thật | `IndexedDbRepository` trong browser hoặc `fake-indexeddb` | NOT TESTED; QA-018 |
| Component | React DOM/Testing Library | NOT TESTED; QA-018 |
| E2E | Playwright `tests/e2e/offline.spec.ts` | NOT TESTED; lần chạy trước bị treo |
| Coverage | Vitest coverage provider | NOT TESTED; QA-017 |

## 2. Nguyên tắc test

- Test phải tạo dữ liệu đầu vào, thực hiện thao tác và assert kết quả nghiệp vụ; không dùng assertion tồn tại đơn thuần.
- Bug chưa sửa dùng `it.fails` theo PROTOCOL §7 để suite vẫn xanh nhưng tự lộ ra khi implementation được sửa.
- Không dùng `skip`, `todo`, `describe.skip` hoặc `xit`; static search phase này không tìm thấy các mẫu đó.
- Regression test đặt cạnh module được test, với mã issue trong tên test khi đã xác nhận.
- Chạy suite ở `Asia/Ho_Chi_Minh` và `UTC` để kiểm tra logic ngày/giờ.

## 3. Ma trận ưu tiên

| Ưu tiên | Module/luồng | Test hiện có | Khoảng trống |
|---|---|---|---|
| P0 | Recurrence, validation, task status, countdown | `src/lib/rrule*.test.ts`, `src/domain/validation.test.ts`, `src/lib/tasks.test.ts`, `src/lib/countdown.test.ts` | Semantics 730/COUNT+EXDATE cần quyết định |
| P0 | Merge, backup, Drive sync/recovery | `src/domain/merge.test.ts`, `src/data/backup.test.ts`, `src/data/data-integrity.regression.test.ts` | Transaction/IndexedDB thật chưa có |
| P1 | Google fetch/auth/sync | `src/lib/googleFetch.test.ts`, `googleAuth.test.ts`, `googleSync.test.ts` | Tài khoản thật và UI flow chưa có |
| P1 | Drive adapter | `src/data/driveAdapter.test.ts` | Upload retry đang là QA-015 expected fail |
| P1 | PIN lockout/activity | `src/lib/pinLockout.test.ts`, `activityStore.test.ts` | UI PIN flow chưa có component test |
| P2 | Calendar/task/activity/settings UI | Không có `*.test.tsx` | QA-018 |
| P2 | Offline/reload/reconnect | `tests/e2e/offline.spec.ts` tồn tại | Browser run chưa hoàn tất |

## 4. Regression policy

Các lỗi đã xác nhận QA-005, QA-006, QA-010, QA-011, QA-012 và QA-015 có test tái hiện chạy được dưới dạng `it.fails`; L-01 vẫn có test `it.fails` theo lead chưa được chốt thành issue riêng. Phase này không tự chuyển các test đó thành PASS và không sửa production code để làm test đạt.

## 5. Exit criteria

- Unit suite và typecheck chạy được: **PASS**.
- Hai timezone chạy được với cùng kết quả: **PASS**.
- Test regression cho lỗi đã xác nhận: **PASS về hiện diện/chạy**, các lỗi mở vẫn **FAIL expected**.
- Coverage số học, component runtime, IndexedDB thật và E2E: **NOT TESTED**.

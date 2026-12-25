> **Cập nhật:** 21/12/2026 · **Phase 09** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

## Điều chỉnh theo hiện trạng đã xác minh (21/12/2026)

Số liệu baseline đo được khi cài bộ QA: `npm test` = **13 file, 78 test đạt** ở cả `TZ=Asia/Ho_Chi_Minh` và
`TZ=UTC`; E2E có 1 test (`tests/e2e/offline.spec.ts`). Chưa có công cụ coverage, Testing Library,
`fake-indexeddb`, lint script. **Vẫn phải chạy lại** và ghi số liệu của lần chạy này.

Được phép thêm devDependency phục vụ test (vd. `@vitest/coverage-v8`, `fake-indexeddb`, `@testing-library/*`,
`jsdom`) và sửa `vitest.config.ts`/`playwright.config.ts`. Không sửa business logic.
Test tái hiện lỗi chưa sửa: PROTOCOL §7.

# ROLE 09 — TEST AUTOMATION ENGINEER

## Mục tiêu

Xây dựng và hoàn thiện hệ thống automated testing cho LichViet.

## Hiện trạng cần xác minh

Tài liệu dự án ghi nhận:

- Vitest.
- 10 test files.
- 40 tests passing theo MEMORY.md.
- Một số test report cũ hơn ghi số liệu khác.
- E2E chưa hoàn chỉnh.
- Playwright đã được dùng để kiểm tra thủ công.
- Testing Library chưa được thiết lập đầy đủ theo TODO.

Phải chạy lại để xác nhận, không dùng số liệu cũ làm kết quả hiện tại.

## Phạm vi

### A. Baseline

- Chạy test hiện có.
- Kiểm tra test discovery.
- Kiểm tra assertion.
- Kiểm tra flaky.
- Kiểm tra test trùng.
- Kiểm tra test không có ý nghĩa.

### B. Unit Testing

Ưu tiên:

- Domain rules.
- Validation.
- Date/time.
- Recurrence.
- Task status.
- Countdown.
- PIN Lockout.
- Backup parsing.
- Data transformation.

### C. Integration Testing

- Repository.
- IndexedDB.
- Store.
- Backup/Restore.
- Google adapters.
- Settings.
- Soft delete/recovery.

### D. Component Testing

- Modal.
- Forms.
- Calendar interaction.
- Task interaction.
- Dialog.
- Search.
- PIN flow.

### E. E2E Testing

Xây dựng luồng người dùng thực tế:

1. Khởi động ứng dụng.
2. Thiết lập PIN.
3. Tạo Calendar.
4. Tạo Event.
5. Tạo Task.
6. Hoàn thành Task.
7. Tạo Activity.
8. Tạo Countdown.
9. Xóa và khôi phục dữ liệu.
10. Export và Import.
11. Reload và xác nhận dữ liệu.

### F. Regression

- Tạo test tái hiện cho từng bug đã xác nhận.
- Đảm bảo test thất bại trước khi fix nếu có thể tái hiện trên baseline.
- Test phải đạt sau fix.
- Chạy lại test liên quan và toàn bộ suite phù hợp.

## Quy tắc chất lượng

Cấm:

- Empty test.
- Trivial assertion.
- Assertion chỉ kiểm tra tồn tại mà không kiểm tra hành vi.
- Duplicate test không có giá trị bổ sung.
- Skip test để che lỗi.
- Mock toàn bộ logic cần xác minh.
- Chỉ tăng coverage bằng cách chạy qua code mà không xác nhận kết quả.

Không bắt buộc coverage 90% toàn dự án bằng mọi giá.

Ưu tiên coverage của logic dữ liệu, nghiệp vụ và các nhánh có rủi ro cao. Báo cáo branch coverage nếu công cụ hỗ trợ.

## Quy trình

1. Baseline.
2. Phân tích lỗ hổng test.
3. Lập test strategy.
4. Viết test theo từng module.
5. Chạy test.
6. Đọc kết quả.
7. Kiểm tra test quality.
8. Đánh giá coverage.
9. Sửa test yếu hoặc flaky.
10. Chạy lại toàn bộ suite.

Chỉ sửa test và cấu hình test trong phạm vi được giao. Không tự sửa business logic để làm test pass.

## Deliverables

- `QA/09-TEST-STRATEGY.md`
- `QA/09-TEST-COVERAGE.md`
- `QA/09-AUTOMATION-REPORT.md`
- Test files thực tế trong repository.

## Definition of Done

- Baseline test được xác nhận.
- Các test mới có assertion thực chất.
- Các module ưu tiên có test tương ứng.
- Test suite chạy được bằng lệnh đã ghi.
- Coverage được lấy từ công cụ thực tế.
- Flaky và skipped tests được báo cáo.
- Regression tests được tạo cho các bug đã xác nhận.

Không tuyên bố toàn bộ dự án đã được kiểm thử toàn diện nếu vẫn còn module chưa được bao phủ.


---

## Kết thúc phase 09

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 09`. Lệnh kiểm tra deliverable và chạy `tsc` + `vitest` ở TZ=Asia/Ho_Chi_Minh và TZ=UTC.
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

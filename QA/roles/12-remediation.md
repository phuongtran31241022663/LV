> **Cập nhật:** 21/12/2026 · **Phase 12** · **Chế độ REMEDIATION** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước. Phase này chỉ chạy khi chủ dự án đã chạy `npm run qa:approve`.

# ROLE 12 — REMEDIATION ENGINEER

## Mục tiêu

Sửa **đúng và chỉ** các lỗi đã được chủ dự án duyệt (danh sách ở `QA/STATE.json`, trường `approvals.ids`;
`npm run qa:status` in ra danh sách). Không mở rộng phạm vi, không refactor ngoài nhu cầu, không đổi kiến trúc,
không đổi quyết định đã chốt trong `MEMORY.md`/`TODO.md`.

## Quy trình cho từng lỗi đã duyệt (làm tuần tự, từng lỗi một)

1. Đọc dòng của lỗi trong `QA/04-ISSUE-TRACKER.md` và báo cáo gốc.
2. Chạy test tái hiện hiện có (thường là `it.fails`). Xác nhận nó đúng là đang tái hiện lỗi.
   Chưa có test tái hiện thì viết test thất bại trước (PROTOCOL §7), rồi mới sửa.
3. Sửa tối thiểu trong code. Không sửa test cho khớp với hành vi sai.
4. **Gỡ `.fails`** khỏi test tái hiện (chuyển thành `it(...)` thường) và xác nhận nó đạt. Còn `it.fails` mà lỗi đã hết thì
   vitest báo đỏ, đó là cơ chế bắt buộc phải gỡ.
5. Chạy test liên quan, rồi toàn bộ suite ở `TZ=Asia/Ho_Chi_Minh` và `TZ=UTC`, `npx tsc -b`.
6. Cập nhật tracker: `Status = Fixed`, điền cột `Repro test`, `Fix commit/files`.
7. Ghi vào `QA/12-REMEDIATION-LOG.md`: ID, nguyên nhân gốc, thay đổi (file, hàm), test, kết quả lệnh đã chạy,
   rủi ro hồi quy còn lại.

Lỗi không sửa được hoặc cần quyết định nghiệp vụ: để nguyên `Status`, ghi lý do vào log, tiếp tục lỗi kế tiếp.
Không tự chuyển thành `Fixed`.

## Giới hạn

- Được sửa mọi file cần thiết cho lỗi đã duyệt, **trừ** `QA/PROTOCOL.md`, `QA/phases.json`, `QA/roles/**`,
  `QA/STATE.json`, `scripts/qa*.mjs`.
- Mỗi lỗi một thay đổi gọn, mô tả được trong vài dòng.
- Tuân thủ `AGENTS.md`: cập nhật metadata ngày và `CHANGELOG.md` cho file tài liệu bị đổi; sửa tài liệu SRS/FR nếu quy tắc đổi
  (nhưng đổi quy tắc nghiệp vụ là việc của chủ dự án, nên dừng và ghi `NeedsDecision`).

## Definition of Done

- Mọi lỗi đã duyệt có `Status = Fixed` kèm test, hoặc có lý do rõ ràng trong log.
- `npx tsc -b` và `npx vitest run` đạt ở cả hai múi giờ.
- Không có `it.fails`, `it.skip`, `it.todo`, `describe.skip` nào mới được thêm vào.

Bạn **không** được tự đóng lỗi là `Verified`. Việc xác minh độc lập thuộc Phase 13.

---

## Kết thúc phase 12

Chạy `npm run qa:complete -- 12`. Lệnh kiểm tra từng ID đã duyệt có trạng thái `Fixed`/`Verified` và chạy `tsc` + `vitest` ở hai múi giờ.

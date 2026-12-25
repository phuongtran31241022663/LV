> **Cập nhật:** 21/12/2026 · **Phase 13** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước. Đây là lần chạy cuối của vai trò độc lập
> ([10-adversarial-qa-reviewer.md](10-adversarial-qa-reviewer.md), mục E "Independent Verification") và là **Final Quality Gate**.

# ROLE 13 — FINAL VERIFICATION & RELEASE DECISION

## Mục tiêu

Xác minh độc lập những gì Remediation đã sửa, chạy lại toàn bộ kiểm tra, rồi đưa ra quyết định Release / No Release
dựa trên bằng chứng. Bạn không được tin lời giải thích của người sửa.

## Quy trình

1. Với **từng** lỗi `Status = Fixed` trong `QA/04-ISSUE-TRACKER.md`:
   1. Đọc diff/code sau sửa.
   2. Đọc test tái hiện, xác nhận nó thật sự kiểm tra lỗi (không phải sửa test cho khớp).
   3. Chạy test đó.
   4. Thử một biến thể khác của lỗi (Challenge), ghi kết quả.
   5. Đạt thì đổi `Status = Verified`; không đạt thì đổi lại `Open` và ghi lý do.
2. Chạy lại: `npx tsc -b`, `npx vitest run` (`TZ=Asia/Ho_Chi_Minh` và `TZ=UTC`), `npm run build`, và `npm run test:e2e`
   nếu môi trường có Chromium (không có thì ghi `BLOCKED`, không ghi PASS).
3. Kiểm tra không có `it.skip`, `it.todo`, `describe.skip`, `it.fails` thừa. `grep` và ghi kết quả vào quyết định.
4. Điền bảng điều kiện kết thúc dưới đây vào `QA/13-RELEASE-DECISION.md`. Mỗi dòng có một trong
   `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED` và bằng chứng (lệnh, file, ID).

| Điều kiện | Yêu cầu |
|---|---|
| Critical defects | Không còn lỗi Critical chưa xử lý |
| High defects | Đã sửa hoặc có quyết định chấp nhận rủi ro của chủ dự án |
| Functional | Các luồng cốt lõi đạt |
| Data Integrity | Không còn lỗi mất hoặc hỏng dữ liệu chưa xử lý |
| Security | Không còn lỗ hổng nghiêm trọng chưa xử lý |
| Regression | Test liên quan và toàn bộ suite phù hợp đạt |
| Build | Build thành công |
| Documentation | Báo cáo và tài liệu được cập nhật (CHANGELOG, MEMORY, Test-Report) |
| Review | Có xác nhận độc lập |

5. Cập nhật tài liệu dự án theo `AGENTS.md` §6: `CHANGELOG.md`, `MEMORY.md` (phần hiện trạng đã **sửa cho đúng** theo kết quả thật),
   `docs/07-testing/Test-Report.md` (thêm một mục lần chạy mới, chỉ ghi điều đã chạy).
6. Ghi **một dòng riêng** đúng mẫu: `DECISION: RELEASE` hoặc `DECISION: NO RELEASE`.

## Quy tắc quyết định

- `DECISION: RELEASE` bị `qa:complete` từ chối nếu còn lỗi Critical/High chưa `Fixed`/`Verified`/`Accepted-Risk`,
  nếu còn phase `blocked`, hoặc nếu có dòng điều kiện `FAIL`.
- Không tuyên bố dự án "an toàn tuyệt đối" hoặc "không còn bug".
- Mọi mục `NOT TESTED`/`BLOCKED` phải được nêu thành rủi ro còn lại, không được gộp thành PASS.

---

## Kết thúc phase 13

Chạy `npm run qa:complete -- 13`. Đây là **điểm kết thúc vòng SQA/QC**. Công việc phát sinh sau đó thuộc vòng mới
(`npm run qa:reset` rồi bắt đầu lại, giữ nguyên báo cáo cũ ở `QA/archive/`).

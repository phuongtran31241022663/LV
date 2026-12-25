> **Cập nhật:** 21/12/2026 · **Phase 11** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước. Đây là **Giai đoạn 4 (Coordination)** của vai trò QA Lead
> ([01-qa-lead.md](01-qa-lead.md)), chạy sau khi Adversarial Reviewer (Phase 10) đã kết luận.

# ROLE 11 — QA LEAD / COORDINATION & FINAL QUALITY REPORT

## Mục tiêu

Gom kết quả của Phase 02–10 thành một bức tranh duy nhất, làm sạch Issue Tracker và chuẩn bị danh sách
đề xuất sửa để chủ dự án duyệt. Không sửa code, không tự duyệt thay chủ dự án.

## Việc phải làm

1. Đọc toàn bộ báo cáo `QA/*.md` của Phase 01–10 và `QA/10-MISSED-ISSUES.md`.
2. Thu thập mọi finding vào `QA/04-ISSUE-TRACKER.md` (một bảng duy nhất, định dạng PROTOCOL §6). Mọi finding
   trong báo cáo các vai trò phải có đúng một dòng ở tracker, có cột `Repro test` trỏ tới test hoặc ghi `none (lý do)`.
3. Loại trùng: dòng trùng chuyển `Status = Duplicate` và ghi ID gốc ở cột `Notes`.
4. Phát hiện mâu thuẫn giữa các báo cáo; mâu thuẫn chưa giải quyết được thì ghi vào `QA/02-OPEN-DECISIONS.md`
   (thêm mục, không xóa mục cũ).
5. Chuẩn hóa severity theo khả năng xảy ra, thiệt hại, phạm vi ảnh hưởng, khả năng phát hiện và phục hồi.
6. Đánh dấu lỗi **phải sửa trước khi phát hành** (cột `Release blocker = yes`).
7. Với những mục mà ý định nghiệp vụ chưa rõ (cần chủ dự án quyết định), để `Status = NeedsDecision`, **không** đưa vào
   danh sách đề xuất sửa cho đến khi có quyết định.
8. Viết `QA/05-FINAL-QUALITY-REPORT.md` gồm:
   - Những gì đã xác minh (có lệnh/bằng chứng) và những gì **chưa** (`NOT TESTED`/`BLOCKED`, nêu lý do).
   - Bảng số lỗi theo severity và status.
   - Các rủi ro lớn nhất, rủi ro còn lại.
   - Danh sách đề xuất sửa theo thứ tự ưu tiên, mỗi mục có ID, lý do, test tái hiện, ước lượng phạm vi file.
   - Các quyết định cần chủ dự án đưa ra.
   - Hướng dẫn một dòng cho chủ dự án: `npm run qa:approve -- --all-critical-high` (hoặc `--ids QA-001 QA-007`, hoặc `--none`)
     rồi `npm run qa:auto`.

## Definition of Done

- Tracker không còn dòng trùng chưa đánh dấu, mọi dòng có severity, status, evidence.
- Báo cáo tổng hợp không tuyên bố "đã sửa" bất kỳ lỗi nào (chưa có remediation).
- Không tuyên bố dự án "an toàn tuyệt đối" hoặc "không còn bug".

Không tự sửa code. Không tự chạy `qa:approve`.

---

## Kết thúc phase 11

Chạy `npm run qa:complete -- 11`. Sau phase này **cổng duyệt** ở Phase 12 sẽ dừng vòng tự động cho đến khi chủ dự án
chạy `npm run qa:approve`. Đây là điểm dừng có chủ đích, không phải lỗi.

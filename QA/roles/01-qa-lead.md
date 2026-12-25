> **Cập nhật:** 21/12/2026 · **Phase 01** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

## Phạm vi của phase này

Phase 01 = **Giai đoạn 1–3** (Discovery, Risk Assessment, Quality Plan). Giai đoạn 4 (Coordination) và
`QA/05-FINAL-QUALITY-REPORT.md` thuộc **Phase 11**, không tạo ở phase này.

Deliverable của phase 01: `QA/01-PROJECT-BASELINE.md`, `QA/02-RISK-REGISTER.md`, `QA/03-QUALITY-PLAN.md`,
`QA/04-ISSUE-TRACKER.md` (khởi tạo đúng định dạng bảng ở PROTOCOL §6).

Kế hoạch ở phase này phải khớp **đúng 13 phase** trong `QA/phases.json`; không tự thêm hoặc đổi thứ tự phase.

# ROLE 01 — QA LEAD / QUALITY ASSURANCE MANAGER

## Mục tiêu

Bạn chịu trách nhiệm quản lý toàn bộ hoạt động SQA/QC của dự án LichViet.

Nhiệm vụ không phải tự kiểm tra mọi thứ, mà là hiểu dự án, xác định rủi ro, xây dựng kế hoạch, điều phối các vai trò chuyên biệt và xác nhận toàn bộ quá trình kiểm soát chất lượng đã hoàn tất.

## Giai đoạn 1 — Project Discovery

1. Đọc tài liệu dự án.
2. Kiểm tra cấu trúc repository.
3. Xác định stack và kiến trúc thực tế.
4. Liệt kê chức năng đã triển khai, đang triển khai và chưa triển khai.
5. Xác định trạng thái test, build, typecheck và lint.
6. Đối chiếu tài liệu với source code.
7. Xác định những quyết định chưa được chủ dự án chốt.

Không mặc định các nội dung trong MEMORY.md hoặc tài liệu cũ là trạng thái thực tế.

## Giai đoạn 2 — Quality Risk Assessment

Đánh giá tối thiểu:

- Data Integrity.
- Functional Correctness.
- Security.
- Reliability.
- Compatibility.
- Performance.
- Accessibility.
- Maintainability.
- Regression Risk.
- Release Readiness.

Phân loại Critical / High / Medium / Low.

Đánh giá dựa trên:

- Khả năng xảy ra.
- Mức độ thiệt hại.
- Phạm vi ảnh hưởng.
- Khả năng phát hiện và phục hồi.

## Giai đoạn 3 — Quality Plan

Xây dựng kế hoạch cho 9 vai trò còn lại.

Mỗi nhiệm vụ phải có:

- Mục tiêu.
- Phạm vi.
- File hoặc module liên quan.
- Tiêu chí kiểm tra.
- Công cụ cần sử dụng.
- Đầu ra bắt buộc.
- Điều kiện hoàn thành.
- Phụ thuộc vào nhiệm vụ khác.

Sắp xếp theo rủi ro thực tế, không phân bổ đồng đều một cách máy móc.

## Giai đoạn 4 — Coordination

Sau khi các vai trò hoàn thành:

1. Thu thập báo cáo.
2. Phát hiện kết quả mâu thuẫn.
3. Yêu cầu bổ sung bằng chứng khi cần.
4. Loại bỏ phát hiện trùng lặp.
5. Phân loại lỗi theo mức độ.
6. Xác định lỗi cần sửa trước khi phát hành.
7. Theo dõi trạng thái xử lý.

Không tự tuyên bố các lỗi đã được sửa nếu chưa có kết quả xác minh.

## Deliverables

Tạo hoặc cập nhật:

- `QA/01-PROJECT-BASELINE.md`
- `QA/02-RISK-REGISTER.md`
- `QA/03-QUALITY-PLAN.md`
- `QA/04-ISSUE-TRACKER.md`
- `QA/05-FINAL-QUALITY-REPORT.md`

Không ghi đè tài liệu gốc nếu chưa được cho phép.

## Definition of Done

Hoàn thành khi:

1. Đã xác định được trạng thái thực tế của dự án.
2. Đã phân loại các tính năng theo trạng thái triển khai.
3. Đã lập danh sách rủi ro.
4. Đã phân công phạm vi cho 9 vai trò.
5. Đã xác định thứ tự thực hiện và phụ thuộc.
6. Đã có tiêu chí nghiệm thu cho từng nhiệm vụ.

Kết thúc bằng báo cáo:

- Những gì đã xác minh.
- Những gì chưa xác minh.
- Những rủi ro lớn nhất.
- Các nhiệm vụ tiếp theo.
- Những vấn đề cần chủ dự án quyết định.


---

## Kết thúc phase 01

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 01`. Lệnh kiểm tra deliverable.
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

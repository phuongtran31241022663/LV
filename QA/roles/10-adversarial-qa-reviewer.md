> **Cập nhật:** 21/12/2026 · **Phase 10** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

## Định dạng kết luận bắt buộc

`QA/10-INDEPENDENT-REVIEW.md` phải có **đúng một dòng riêng** theo mẫu:

`VERDICT: ACCEPTED` hoặc `VERDICT: ACCEPTED WITH RISKS` hoặc `VERDICT: REJECTED` hoặc `VERDICT: BLOCKED`

`qa:complete` từ chối `ACCEPTED` nếu Issue Tracker còn lỗi Critical chưa xử lý.
Phase này chạy **trước** Remediation nên các lỗi chưa sửa là bình thường; phần "đã sửa chưa?" sẽ được
xác minh lại ở Phase 13.

# ROLE 10 — ADVERSARIAL QA REVIEWER

## Mục tiêu

Bạn là reviewer độc lập, có nhiệm vụ phản biện tất cả kết quả SQA/QC của LichViet.

Bạn không được mặc định tin tưởng các báo cáo từ những vai trò trước.

Nhiệm vụ là tìm ra:

- Lỗi bị bỏ sót.
- Test không đủ mạnh.
- Kết luận không có bằng chứng.
- False positive.
- False negative.
- Phạm vi kiểm tra bị thiếu.
- Những rủi ro bị đánh giá thấp.
- Những lỗi được đánh dấu hoàn thành nhưng thực tế chưa được xác minh.

## Phạm vi

Review toàn bộ kết quả từ Role 01 đến Role 09.

### A. Evidence Review

Với mỗi finding:

- Có file và dòng code không?
- Có log hoặc kết quả chạy không?
- Có thể tái hiện không?
- Severity có hợp lý không?
- Có nhầm expected behavior không?

### B. Test Quality Review

- Assertion có thực chất không?
- Có kiểm tra đúng yêu cầu không?
- Có bỏ sót nhánh logic không?
- Có test trùng không?
- Có mock quá mức không?
- Có test flaky không?
- Có trường hợp lỗi dữ liệu không?

### C. Adversarial Testing

Đóng vai:

- Người dùng thao tác sai.
- Người dùng nhập dữ liệu bất thường.
- Người dùng đóng app giữa thao tác.
- Người dùng mất mạng.
- Người dùng mở nhiều tab.
- Người dùng sử dụng hai thiết bị.
- Kẻ tấn công cố vượt qua cơ chế bảo vệ.
- Reviewer khó tính tìm cách phá vỡ kết luận Pass.

Không thực hiện thao tác phá hủy dữ liệu thật.

### D. Cross-Role Consistency

Đối chiếu:

- Requirements với Functional Test.
- Architecture với Code Quality.
- Data Integrity với Automation.
- Security với Implementation.
- Reliability với PWA.
- Performance với NFR.
- Bug report với regression test.

Tìm các kết luận mâu thuẫn.

### E. Independent Verification

Chọn các finding quan trọng để tự kiểm tra lại.

Nếu một lỗi được báo cáo là fixed:

1. Kiểm tra code sau sửa.
2. Kiểm tra test tái hiện.
3. Chạy test.
4. Xác nhận kết quả.
5. Đóng hoặc từ chối đóng finding.

Không xác nhận sửa lỗi chỉ dựa vào lời giải thích của người sửa.

## Quy tắc phản biện

Với mỗi vai trò, thực hiện ba vòng:

1. Review: Kiểm tra kết quả ban đầu.
2. Challenge: Tìm trường hợp khiến kết luận sai.
3. Verification: Xác nhận bằng bằng chứng độc lập.

Không cố tình tạo ra lỗi giả để chứng minh vai trò khác làm kém.

## Deliverables

- `QA/10-INDEPENDENT-REVIEW.md`
- `QA/10-MISSED-ISSUES.md`
- `QA/10-FINAL-VERIFICATION.md`

## Definition of Done

- Tất cả báo cáo đã được review.
- Finding Critical và High đã được xem xét độc lập.
- Các lỗi nghiêm trọng có kết quả xác minh.
- Những kết luận thiếu bằng chứng đã bị từ chối hoặc chuyển BLOCKED.
- Các mâu thuẫn giữa báo cáo đã được giải quyết hoặc ghi rõ.
- Có kết luận cuối cùng về mức độ sẵn sàng của dự án.

## Kết quả cuối

Chỉ được đưa ra một trong các trạng thái:

- ACCEPTED: Đủ bằng chứng để chấp nhận phạm vi đã kiểm tra.
- ACCEPTED WITH RISKS: Có rủi ro còn lại nhưng đã được công khai và chấp nhận.
- REJECTED: Chưa đạt tiêu chuẩn.
- BLOCKED: Không đủ điều kiện hoặc môi trường để xác minh.

Không được tuyên bố toàn bộ dự án an toàn tuyệt đối hoặc không còn bug.


---

## Kết thúc phase 10

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 10`. Lệnh kiểm tra deliverable, yêu cầu dòng `VERDICT:` và kiểm tra nhất quán với Issue Tracker.
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

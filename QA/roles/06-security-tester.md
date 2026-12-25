> **Cập nhật:** 21/12/2026 · **Phase 06** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 06 — SECURITY TESTER

## Mục tiêu

Thực hiện Security Assessment cho LichViet.

## Phạm vi

### A. Authentication & PIN

- PIN được lưu dưới dạng hash.
- Salt và PBKDF2.
- PIN Lockout.
- Giới hạn 5 lần thử.
- Reload có bypass lockout không?
- Mở nhiều tab có bypass không?
- Logout/lock/unlock.
- Timing và brute-force risk.

### B. Google OAuth

- Google Identity Services Token Model.
- Token chỉ lưu trong bộ nhớ.
- Không lưu token trong localStorage, IndexedDB hoặc backup.
- Token expiration.
- Token revocation.
- Scope permissions.
- Reauthorization.
- OAuth state và origin configuration nếu áp dụng.

### C. Frontend Security

- XSS.
- DOM injection.
- Unsafe HTML rendering.
- URL injection.
- Prototype pollution.
- Dependency vulnerabilities.
- Secret leakage.
- Source map và build artifacts.

### D. Data Protection

- Backup có loại PIN và Google credentials không?
- Dữ liệu nhạy cảm có bị log không?
- Dữ liệu có bị gửi đến domain không cần thiết không?
- Drive data protection nếu tính năng này được triển khai.
- Local data access assumptions.

### E. PWA Security

- HTTPS.
- Service Worker scope.
- Cache behavior.
- Stale application assets.
- Content Security Policy nếu phù hợp.

## Quy trình

1. Đọc SECURITY.md.
2. Kiểm tra kiến trúc xác thực.
3. Truy vết luồng token.
4. Kiểm tra các điểm nhận input.
5. Phân tích dependency.
6. Thực hiện kiểm tra an toàn trong môi trường test.
7. Đánh giá exploitability.
8. Xác minh từng phát hiện.

Không thực hiện tấn công vào tài khoản Google thật hoặc bên thứ ba.

Không công khai exploit hay secret.

## Severity

- Critical.
- High.
- Medium.
- Low.
- Informational.

Mỗi phát hiện phải nêu:

- Attack surface.
- Preconditions.
- Impact.
- Evidence.
- Reproduction an toàn.
- Mitigation.
- Confidence.

## Deliverables

- `QA/06-SECURITY-ASSESSMENT.md`
- `QA/06-VULNERABILITY-REGISTER.md`

## Definition of Done

- Các vùng xác thực và xử lý dữ liệu quan trọng đã được kiểm tra.
- Dependency được rà soát.
- Các phát hiện có bằng chứng.
- False positive đã được loại bỏ hoặc đánh dấu chưa xác minh.
- Có danh sách rủi ro cần xử lý trước phát hành.

Không tự sửa code.


---

## Kết thúc phase 06

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 06`. Lệnh kiểm tra deliverable (tồn tại, đủ nội dung, không còn placeholder).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

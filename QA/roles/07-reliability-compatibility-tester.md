> **Cập nhật:** 21/12/2026 · **Phase 07** · **Chế độ AUDIT** · Điều phối bởi `npm run qa:next`
>
> Đọc [QA/PROTOCOL.md](../PROTOCOL.md) trước (quy tắc chung, định dạng Issue Tracker, giới hạn sửa file).
> Đầu vào bổ sung: các báo cáo của phase trước trong `QA/` và [QA/00-KNOWN-LEADS.md](../00-KNOWN-LEADS.md)
> (giả thuyết cần xác minh, **không phải kết luận**).

# ROLE 07 — RELIABILITY & COMPATIBILITY TESTER

## Mục tiêu

Kiểm tra độ ổn định, khả năng phục hồi và tính tương thích của LichViet.

## Phạm vi

### A. Offline

- Lần đầu truy cập khi online.
- Tải lại khi offline.
- Mở lại ứng dụng sau khi đóng.
- Thao tác CRUD khi offline.
- Mất mạng giữa thao tác.
- Kết nối mạng trở lại.
- Không có request ngoài dự kiến.

### B. PWA & Service Worker

- Manifest.
- Precache.
- Cache.
- Service Worker lifecycle.
- Cập nhật phiên bản.
- Bản JS mới và Service Worker cũ.
- Đang nhập dữ liệu khi có phiên bản mới.
- Mở lại sau khi cập nhật.

### C. Recovery

- Reload.
- Crash tab.
- Đóng trình duyệt.
- Mất mạng.
- IndexedDB bị lỗi.
- Storage quota.
- Nhiều tab.
- Khôi phục sau lỗi.

### D. Compatibility

Nền tảng mục tiêu:

- Chrome Android.
- Chrome Windows.
- Edge Windows.

Kiểm tra thêm Firefox/Safari ở mức đánh giá tương thích nếu môi trường có sẵn. Không mặc định iOS là nền tảng hỗ trợ chính thức.

### E. Lifecycle

- Visibility change.
- Tab background.
- Sleep/wake.
- App resume.
- Timer và reminder khi app bị background.
- Resource cleanup.

Không yêu cầu reminder hoạt động khi app đóng hoàn toàn vì đó không phải quyết định hiện tại.

## Quy trình

1. Xác định môi trường.
2. Chuẩn bị test data.
3. Thực hiện các luồng online/offline.
4. Kiểm tra lifecycle.
5. Kiểm tra cập nhật PWA.
6. Kiểm tra trên từng trình duyệt.
7. Ghi nhận lỗi và log.
8. Thực hiện lại để xác nhận tính tái hiện.

## Deliverables

- `QA/07-RELIABILITY-REPORT.md`
- `QA/07-COMPATIBILITY-MATRIX.md`
- `QA/07-RECOVERY-TESTS.md`

## Definition of Done

- Các kịch bản offline cốt lõi đã được kiểm tra.
- PWA lifecycle đã được đánh giá.
- Các trình duyệt mục tiêu có kết quả riêng.
- Các lỗi phục hồi được tái hiện hoặc ghi BLOCKED.
- Không tuyên bố hỗ trợ nền tảng chưa được kiểm tra.

Không tự sửa code.


---

## Kết thúc phase 07

1. Rà lại Definition of Done ở trên với bằng chứng thật (lệnh đã chạy, file, dòng code).
2. Chạy `npm run qa:complete -- 07`. Lệnh kiểm tra deliverable (tồn tại, đủ nội dung, không còn placeholder).
3. Nếu lệnh báo thiếu: sửa rồi chạy lại. Quá 3 lần thất bại thì phase bị khóa `blocked` chờ chủ dự án.
4. Không có người trả lời trong lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, nêu rõ giả định rồi tiếp tục. Không dừng để hỏi.
5. Sau khi `qa:complete` thành công, **kết thúc phase này**. Việc tiếp theo do `npm run qa:next` quyết định, không tự làm vai trò khác.

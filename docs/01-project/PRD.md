# PRD — LichViet

> **Cập nhật:** 22/12/2026 · **Liên quan:** [SRS](../02-requirements/SRS.md) · [Lộ trình](ROADMAP.md)

*Cập nhật 18/12/2026. Mục có chữ "đề xuất" là gợi ý, chưa được chủ dự án duyệt.*

## Là gì
Ứng dụng quản lý thời gian cá nhân bằng tiếng Việt, gộp **lịch (Event), việc cần làm (Task), nhật ký hoạt động (Activity), đếm ngược (Countdown)** trong một giao diện. Giống Google Calendar về cách dùng, và đồng bộ hai chiều với Google để thông báo vẫn do Google Calendar trên điện thoại lo.

## Vì sao
- Lịch, việc cần làm, nhật ký nằm rải rác; Google Calendar không có Task theo giờ, ma trận ưu tiên, nhật ký.
- Công cụ phổ biến mặc định tiếng Anh, giờ/ngày kiểu Mỹ, nhiều nhãn thừa.
- Chưa có chỗ nhìn nhanh "việc/sự kiện sắp tới còn bao lâu".

## Cho ai
Một người dùng duy nhất, người Việt, dùng ứng dụng trên Android hoặc Windows và có thể đồng bộ dữ liệu qua tài khoản Google của chính mình.

## Quyết định đã chốt
- Giờ cố định Việt Nam, `dd/MM/yyyy`, 24 giờ, tuần bắt đầu Thứ Hai, không nhãn thừa.
- Bảo vệ cục bộ bằng PIN; tài khoản Google chỉ dùng để đồng bộ dữ liệu.
- Event cả ngày: ngày kết thúc là ngày cuối (tính cả ngày đó).
- Task có giờ: quá hạn khi bây giờ > hạn.
- Xóa là mềm, khôi phục được trong 90 ngày. LichViet không tự gửi thông báo Event.

## Không làm
Khách mời, Google Meet, đính kèm, chia sẻ lịch, thông báo web/email, nhiều người dùng, đổi múi giờ.

## Rủi ro chính
1. **Đồng bộ Google trên host tĩnh** chỉ chạy khi ứng dụng đang mở; cần kiểm tra OAuth và thử lại khi mất mạng (cao).
2. **Event lặp** phức tạp (ngoại lệ, tách chuỗi) → thiết kế sớm, test riêng.
3. Xung đột đồng bộ chọn nhầm bản khi đồng hồ thiết bị lệch → merge theo `updatedAt` từng bản ghi và giữ tombstone.

## Thành công là gì *(đề xuất)*
- Giao diện: các yêu cầu Must đều "Có".
- Dữ liệu: dữ liệu cục bộ còn sau khi tải lại; PIN khóa giao diện trên thiết bị.
- Đồng bộ: Event tạo ở một phía xuất hiện ở phía kia.
- Dùng thật: là nơi chính thêm Event/Task trong 2 tuần liên tục.

## Đọc tiếp
`ROADMAP.md` · `TODO.md` (việc chưa làm, câu hỏi mở) · `CONVENTIONS.md` · `02-requirements/SRS.md`

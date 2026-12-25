# Test Cases

> **Cập nhật:** 24/12/2026 · **Liên quan:** [FR](../02-requirements/FR.md) · [Test Plan](Test-Plan.md)

> **Ghi chú chuyển kiến trúc:** Các ca mô tả API/PHP/MySQL/InfinityFree là ca di sản và không dùng để đánh giá G1–G11. Ca hiện hành phải kiểm tra UI, hàm miền và `Repository` IndexedDB; ca Google/OAuth để G12.

**Mục lục**
<!-- toc -->
- [Quản lý Calendar (`CAL`)](#quản-lý-calendar-cal)
- [Quản lý Event (`EVT`)](#quản-lý-event-evt)
- [Nhắc (Reminder) (`REM`)](#nhắc-reminder-rem)
- [Hiển thị lịch (`DSP`)](#hiển-thị-lịch-dsp)
- [Quản lý Task (`TSK`)](#quản-lý-task-tsk)
- [Ghi nhận hoạt động (Activity) (`ACT`)](#ghi-nhận-hoạt-động-activity-act)
- [Thùng rác (dùng chung) (`TRS`)](#thùng-rác-dùng-chung-trs)
- [Đồng bộ Google (`SYN`)](#đồng-bộ-google-syn)
- [Cài đặt chung & đăng nhập (`SET`)](#cài-đặt-chung--đăng-nhập-set)
- [Đếm ngược (Countdown) (`CDN`)](#đếm-ngược-countdown-cdn)
- [Yêu cầu giao diện bổ sung từ review (`UX`)](#yêu-cầu-giao-diện-bổ-sung-từ-review-ux)
- [Phi chức năng (`NFR`)](#phi-chức-năng-nfr)
<!-- /toc -->

Danh sách ca kiểm thử, suy từ [FR](../02-requirements/FR.md) và [NFR](../02-requirements/NFR.md). Chiến lược: [Test-Plan](Test-Plan.md). Kết quả đã chạy: [Test-Report](Test-Report.md).

Mã `TC-<NHÓM>-<số>`. Ưu tiên: **P1** chặn phát hành · **P2** quan trọng · **P3** nên có. Mỗi ca trỏ tới FR/NFR nó kiểm tra. Ca mô tả hành vi **đích**; tính năng chưa làm sẽ không đạt cho tới khi làm xong.

## Quản lý Calendar (`CAL`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-CAL-001 | P1 | FR-CAL-001 | **Tạo Calendar đầy đủ thông tin.** Mở hộp thoại tạo Calendar; nhập tên "Dự án A", mô tả, chọn màu Xanh ngọc, chọn tài khoản; lưu. | Calendar xuất hiện ở Sidebar với đúng tên, màu; có mô tả và tài khoản. |
| TC-CAL-002 | P1 | FR-CAL-001 | **Không cho tạo Calendar thiếu tên.** Để trống tên, bấm lưu. | Báo lỗi bắt buộc nhập tên; không tạo Calendar. |
| TC-CAL-003 | P2 | FR-CAL-002 | **Sửa Calendar cập nhật Updated At.** Sửa tên/màu một Calendar; lưu. | Thông tin mới hiển thị; Updated At đổi, Created At giữ nguyên. |
| TC-CAL-004 | P1 | FR-CAL-003 | **Event thuộc đúng một Calendar.** Tạo Event, chọn Calendar A; sau đó đổi sang Calendar B. | Event chỉ hiển thị với màu/nhóm của Calendar B, không nằm ở A. |
| TC-CAL-005 | P2 | FR-CAL-004 | **Nhiều Calendar thuộc nhiều tài khoản.** Tạo 2 Calendar gắn 2 tài khoản Google khác nhau. | Cả hai tồn tại; mỗi Calendar hiển thị đúng nguồn email. |
| TC-CAL-006 | P1 | FR-CAL-005, FR-CAL-006 | **Ẩn rồi bật lại Calendar.** Ẩn Calendar có 3 Event trên tuần đang xem; sau đó bật lại. | Khi ẩn: Event biến mất khỏi lưới; Calendar và Event không bị xóa. Bật lại: Event hiện đủ như trước. |
| TC-CAL-007 | P1 | FR-CAL-007, FR-CAL-008 | **Xóa Calendar đưa Event vào Thùng rác.** Xóa Calendar có 3 Event; xác nhận. | Có hộp thoại xác nhận; sau xác nhận Calendar biến mất, 3 Event nằm trong Thùng rác. |
| TC-CAL-008 | P2 | FR-CAL-007 | **Hủy xác nhận xóa Calendar.** Bấm xóa Calendar rồi chọn Hủy. | Không có thay đổi dữ liệu. |
| TC-CAL-009 | P2 | FR-CAL-009 | **Xóa Calendar không xóa trên Google.** Calendar đã liên kết; xóa trong LichViet; kiểm tra Google Calendar. | Calendar/Event trên Google còn nguyên. |

## Quản lý Event (`EVT`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-EVT-001 | P1 | FR-EVT-001, FR-EVT-003 | **Tạo Event đủ trường.** Tạo Event có giờ với tiêu đề, mô tả, địa điểm, Calendar, bắt đầu/kết thúc, Bận, mốc nhắc. | Event lưu đủ trường; Created At = Updated At = thời điểm tạo. |
| TC-EVT-002 | P1 | FR-EVT-001 | **Tiêu đề bắt buộc.** Để trống tiêu đề, bấm lưu. | Báo lỗi; không tạo Event. |
| TC-EVT-003 | P2 | FR-EVT-002, FR-SYN-012 | **Event không chọn Calendar vào "Chưa phân loại".** Cài tài khoản mặc định = A; tạo Event không chọn Calendar. | Event nằm trong Calendar "Chưa phân loại" của tài khoản A. |
| TC-EVT-004 | P1 | FR-EVT-004, FR-EVT-003 | **Sửa và xóa Event.** Sửa tiêu đề Event; sau đó xóa. | Sửa: Updated At đổi. Xóa: Event vào Thùng rác. |
| TC-EVT-005 | P2 | FR-EVT-005, FR-REM-004 | **Không có tính năng ngoài phạm vi.** Rà soát form Event và Cài đặt. | Không có khách mời, Meet, tệp đính kèm, chia sẻ, thông báo web/email. |
| TC-EVT-006 | P1 | FR-EVT-006 | **Event có giờ hiển thị đúng khung giờ.** Tạo Event 09:30–11:00 ở chế độ Ngày và Tuần. | Khối Event đặt đúng vị trí 09:30–11:00, đúng độ dài. |
| TC-EVT-007 | P1 | FR-EVT-007, FR-REM-005 | **Nhắc mặc định 10 phút khi tạo Event có giờ.** Mở form tạo Event có giờ. | Mốc "10 phút trước" được điền sẵn; có thể đổi, thêm, hoặc chọn Không nhắc. |
| TC-EVT-008 | P1 | FR-EVT-008 | **Event cả ngày chỉ nhập ngày.** Chọn "Cả ngày". | Ô giờ ẩn/vô hiệu; Event hiện ở hàng "Cả ngày". |
| TC-EVT-009 | P2 | FR-EVT-009, FR-REM-008 | **Nhắc mặc định 09:00 cho Event cả ngày.** Tạo Event cả ngày. | Mốc nhắc mặc định 09:00 ngày hôm trước được điền sẵn; có thể đổi hoặc Không nhắc. |
| TC-EVT-010 | P1 | FR-EVT-010 | **Event nhiều ngày liên tục.** Tạo Event từ 10/12 đến 12/12 (có giờ). | Hiển thị liên tục ở ngày 10, 11, 12 trên Month/Week. |
| TC-EVT-011 | P1 | FR-EVT-011 | **Event cả ngày: ngày kết thúc là ngày cuối.** Tạo Event cả ngày với ngày kết thúc 12/12. | Event hiển thị đến hết 12/12; ngày 13/12 không có Event; thời lượng 3 ngày (nếu bắt đầu 10/12). |
| TC-EVT-012 | P2 | FR-EVT-012, FR-EVT-013, FR-EVT-014 | **Cấu hình lặp.** Tạo Event lặp hằng tuần, khoảng cách 2, vào Thứ 2 và Thứ 4, kết thúc sau 6 lần. | Quy tắc lặp được lưu đúng; xem lại form hiển thị đúng cấu hình. |
| TC-EVT-013 | P1 | FR-EVT-016, FR-EVT-012 | **Khai triển lần lặp theo khoảng xem.** Event lặp hằng ngày, không giới hạn; xem tuần 14–20/12. | Hiển thị đúng 7 lần trong tuần; không sinh dữ liệu ngoài khoảng xem. |
| TC-EVT-014 | P1 | FR-EVT-015 | **Giới hạn 730 lần.** Tạo lặp hằng ngày, "không giới hạn". | Chuỗi dừng ở lần thứ 730; giao diện hiển thị ngày kết thúc thực tế (ngày bắt đầu + 729 ngày). |
| TC-EVT-015 | P1 | FR-EVT-017, FR-EVT-018 | **Sửa "Chỉ lần này".** Mở lần thứ 3 của chuỗi, đổi giờ, chọn "Chỉ lần này". | Chỉ lần 3 đổi giờ (ngoại lệ); các lần khác giữ nguyên. |
| TC-EVT-016 | P1 | FR-EVT-019 | **Sửa "Lần này và các lần sau".** Mở lần thứ 5, đổi tiêu đề, chọn "Lần này và các lần sau". | Lần 1–4 giữ nguyên; từ lần 5 trở đi mang tiêu đề mới. |
| TC-EVT-017 | P1 | FR-EVT-020 | **Sửa "Toàn bộ chuỗi".** Đổi tiêu đề và quy tắc lặp, chọn "Toàn bộ chuỗi". | Toàn bộ các lần (kể cả đã qua) mang nội dung/quy tắc mới. |
| TC-EVT-018 | P1 | FR-EVT-021 | **Xóa Event lặp theo 3 phạm vi.** Lần lượt xóa: chỉ lần này; lần này và sau; toàn bộ chuỗi. | (1) chỉ lần đó biến mất; (2) từ lần đó trở đi biến mất, trước đó giữ; (3) cả chuỗi và ngoại lệ vào Thùng rác. |

## Nhắc (Reminder) (`REM`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-REM-001 | P1 | FR-REM-001 | **LichViet không tự gửi thông báo Event.** Tạo Event có nhắc; đóng tab LichViet đến giờ nhắc. | LichViet không phát thông báo (kể cả web/email). |
| TC-REM-002 | P1 | FR-REM-002, FR-SYN-008 | **Nhắc hiển thị trên Google Calendar điện thoại.** Tạo Event có nhắc 10 phút trong LichViet; đồng bộ; chờ đến giờ nhắc trên điện thoại. | App Google Calendar phát thông báo đúng giờ. |
| TC-REM-003 | P1 | FR-REM-003 | **Nhắc Task hiển thị khi mở app.** Có Task sắp/đã quá hạn; mở app và bấm chuông. | Popover liệt kê Task quá hạn/sắp tới; bấm mở đúng Task. |
| TC-REM-004 | P1 | FR-REM-006 | **Đổi mặc định chỉ áp dụng Event mới.** Có Event cũ nhắc 10 phút; đổi mặc định thành 30 phút; tạo Event mới. | Event mới nhắc 30 phút; Event cũ vẫn 10 phút. |
| TC-REM-005 | P1 | FR-REM-007 | **Tính thời điểm nhắc.** Event bắt đầu 14:00 nhắc trước 30 phút. | Thời điểm nhắc 13:30 (Asia/Ho_Chi_Minh). |
| TC-REM-006 | P2 | FR-REM-009 | **Tối đa 5 mốc nhắc.** Thêm mốc nhắc cho tới khi đủ 5; thử thêm mốc thứ 6. | Không thêm được mốc thứ 6 (nút ẩn/vô hiệu hoặc báo lỗi). |
| TC-REM-007 | P1 | FR-REM-009 | **Mốc nhắc ngoài khoảng 0–40320 bị từ chối.** Nhập 40321 phút (hoặc 5 tuần) và −1. | Bị từ chối kèm thông báo rõ ràng; nhập 0 và 40320 được chấp nhận. |
| TC-REM-008 | P2 | FR-REM-010 | **Nhắc của Event lặp có ngoại lệ.** Chuỗi hằng ngày 14:00, nhắc 10 phút; lần 3 dời sang 16:00; lần 4 bị xóa. | Lần 3 nhắc 15:50; lần 4 không có nhắc; các lần khác 13:50. |
| TC-REM-009 | P1 | FR-REM-011 | **Nhắc Task theo loại hạn.** Task hạn 10/12 14:00; Task hạn chỉ ngày 10/12; Task không hạn. | Nhắc lúc 14:00; nhắc lúc 09:00 10/12; không có nhắc. |
| TC-REM-010 | P2 | FR-REM-012 | **Hoàn thành/bỏ hoàn thành Task cập nhật nhắc.** Hoàn thành Task có nhắc chưa đến; sau đó bỏ hoàn thành. | Hoàn thành: nhắc bị hủy. Bỏ hoàn thành: nhắc được tính lại theo hạn hiện tại. |
| TC-REM-011 | P3 | FR-REM-013 | **Ghi nhận giới hạn nhắc giờ hạn Task.** Đọc tài liệu/Giao diện Cài đặt. | Có ghi chú rõ: nhắc theo giờ hạn Task chỉ trong LichViet. |

## Hiển thị lịch (`DSP`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-DSP-001 | P1 | FR-DSP-001 | **Chế độ Ngày với Event trùng giờ.** Tạo 3 Event trùng giờ trong một ngày; xem chế độ Ngày. | Cả 3 hiển thị (chia làn), chọn được từng cái; Event cả ngày nằm khu riêng. |
| TC-DSP-002 | P1 | FR-DSP-001, FR-DSP-002 | **Thuật toán chia làn Event trùng giờ.** Cho 4 khoảng: A 09:00–10:00, B 09:30–10:30, C 10:00–11:00, D 15:00–16:00. | A,B khác làn; C dùng lại làn của A (chỉ chạm điểm); D một làn. |
| TC-DSP-003 | P1 | FR-DSP-002, FR-DSP-009 | **Tuần bắt đầu theo cài đặt.** Đổi ngày bắt đầu tuần Thứ Hai ↔ Chủ Nhật; bật/tắt hiển thị cuối tuần. | Tuần hiển thị 7 ngày bắt đầu đúng; khi tắt cuối tuần còn 5 ngày. |
| TC-DSP-004 | P1 | FR-DSP-003 | **Chế độ Tháng.** Tháng có Event 1 ngày, nhiều ngày và 5 Event trong một ngày. | Event nhiều ngày liền mạch qua các ô; ngày đông Event xem được đủ; chuyển tháng trước/sau hoạt động. |
| TC-DSP-005 | P2 | FR-DSP-004 | **Chế độ Năm.** Mở chế độ Năm; chọn ngày có chấm Event. | Thấy 12 tháng; ngày có Event được đánh dấu; chọn ngày chuyển sang chế độ chi tiết. |
| TC-DSP-006 | P2 | FR-DSP-005 | **Chế độ Lịch trình.** Mở Schedule với Event cả ngày, nhiều ngày, thường. | Sắp theo thời gian, nhóm theo ngày, mỗi loại ở đúng vị trí. |
| TC-DSP-007 | P2 | FR-DSP-005 | **Schedule chỉ tải khoảng đang xem.** Gọi API lấy Event với from/to của khoảng đang xem. | Chỉ trả Event giao với khoảng; chuỗi lặp được khai triển trong khoảng. |
| TC-DSP-008 | P1 | FR-DSP-006, FR-DSP-007 | **Điều hướng và làm nổi bật.** Bấm Today, trước/sau, chọn ngày bằng Date Picker và Mini Calendar ở các chế độ. | Lịch chuyển đúng; ngày hôm nay nổi bật; ngày/tuần đang xem nổi bật trên Mini Calendar. |
| TC-DSP-009 | P2 | FR-DSP-008 | **Nhớ chế độ xem mặc định.** Đặt mặc định = Tháng; tải lại trang. | Mở lại ở chế độ Tháng. |
| TC-DSP-010 | P1 | FR-DSP-010 | **Định dạng ngày/giờ.** Hiển thị 05/03/2026; giờ 14:30 ở 24h và 12h. | 05/03/2026; 14:30 và 2:30 CH; không có nhãn GMT+7. |
| TC-DSP-011 | P2 | FR-DSP-011 | **Bật/tắt lớp Task.** Có Task có hạn; tắt lớp Task rồi bật lại. | Tắt: Task không hiện trên lịch nhưng vẫn trong danh sách Task; bật: hiện lại. |

## Quản lý Task (`TSK`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-TSK-001 | P1 | FR-TSK-001, FR-TSK-002 | **Tạo Task chỉ với tiêu đề.** Tạo Task chỉ nhập tiêu đề. | Tạo thành công; có ID, Created/Updated At; các trường khác trống. |
| TC-TSK-002 | P1 | FR-TSK-003 | **Hai loại hạn được phân biệt.** Tạo Task hạn chỉ ngày và Task hạn ngày+giờ. | Giao diện hiển thị khác nhau (có/không giờ). |
| TC-TSK-003 | P1 | FR-TSK-004 | **Quá hạn của Task chỉ có ngày.** Hạn 10/12 (không giờ): kiểm tra 10/12 23:59:59 và 11/12 00:00:00. | Chưa quá hạn; quá hạn. |
| TC-TSK-004 | P1 | FR-TSK-005 | **Quá hạn của Task có giờ.** Hạn 10/12 14:00: kiểm tra 13:59:59, 14:00:00, 14:00:01. | Chưa quá hạn; chưa quá hạn (đúng giây hạn); quá hạn. |
| TC-TSK-005 | P1 | FR-TSK-006 | **Ba trạng thái Task.** Task chưa xong chưa quá hạn; chưa xong quá hạn; đã xong quá hạn. | Incomplete; Overdue; Completed. |
| TC-TSK-006 | P1 | FR-TSK-007 | **Hoàn thành Task Overdue ghi thời gian thực tế.** Đánh dấu Task Overdue là hoàn thành; sửa thời gian hoàn thành; bỏ hoàn thành. | Ghi Completed At; sửa được; bỏ hoàn thành thì xóa Completed At. |
| TC-TSK-007 | P1 | FR-TSK-008 | **Đổi hạn xác định lại trạng thái.** Task Overdue; đổi hạn sang tương lai. | Trạng thái thành Incomplete. |
| TC-TSK-008 | P1 | FR-TSK-009 | **Tiến độ Task cha.** 3 Task con, 1 xong; không có Task con. | 33% (1/3); không hiển thị tiến độ. Hoàn thành hết Task con không tự đổi trạng thái cha. |
| TC-TSK-009 | P1 | FR-TSK-010 | **Thao tác Task con.** Mở rộng/thu gọn; thêm, sửa, xóa, đổi trạng thái Task con; thử thêm con cho Task con. | Mọi thao tác hoạt động; không tạo được Task cháu. |
| TC-TSK-010 | P1 | FR-TSK-011 | **Xóa Task cha có Task con.** Xóa Task cha có 2 con; thử Yes và No. | Hộp thoại xác nhận; Yes: cha + 2 con vào Thùng rác; No: không đổi. |
| TC-TSK-011 | P2 | FR-TSK-012 | **Chuyển chế độ Danh sách ↔ Ma trận.** Chuyển qua lại; tải lại trang. | Dữ liệu không đổi; chế độ xem được giữ lại. |
| TC-TSK-012 | P2 | FR-TSK-013 | **Phân nhóm Eisenhower.** 4 tổ hợp Quan trọng/Khẩn cấp. | Rơi vào q1, q2, q3, q4 tương ứng. |

## Ghi nhận hoạt động (Activity) (`ACT`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-ACT-001 | P2 | FR-ACT-001 | **Tạo bản ghi đủ trường.** Nhập tên, kiểu, ngày, giờ, ghi chú. | Lưu đủ trường; có ID và Created/Updated At. |
| TC-ACT-002 | P2 | FR-ACT-002 | **Bản ghi kiểu Thời điểm.** Tạo Thời điểm có ngày, không nhập giờ. | Giờ lưu trống; không có Duration và trạng thái. |
| TC-ACT-003 | P1 | FR-ACT-003 | **Bắt đầu trước → In Progress.** Tạo Khoảng thời gian chỉ có giờ bắt đầu. | Trạng thái In Progress. |
| TC-ACT-004 | P1 | FR-ACT-004, FR-ACT-006 | **Ghi đủ một lần → Completed + Duration.** Tạo Khoảng 08:00–09:15. | Completed; Duration 75 phút; cho phép thời điểm kết thúc trong quá khứ. |
| TC-ACT-005 | P1 | FR-ACT-005 | **Giờ kết thúc trước giờ bắt đầu bị từ chối.** Nhập bắt đầu 09:00, kết thúc 08:00. | Báo lỗi; không lưu. |
| TC-ACT-006 | P2 | FR-ACT-005 | **Kết thúc sang ngày hôm sau.** Bắt đầu 23:00 ngày 10, kết thúc 01:00 ngày 11. | Lưu hợp lệ, Duration 120 phút. |
| TC-ACT-007 | P2 | FR-ACT-007 | **Nhiều In Progress và giữ sau khi đóng app.** Tạo 2 bản ghi In Progress; đóng/mở lại app. | Cả hai vẫn In Progress. |
| TC-ACT-008 | P2 | FR-ACT-008 | **Hỏi tiếp tục khi mở lại app.** Có bản ghi In Progress; đóng và mở lại app; chọn Không tiếp tục. | Hiện hộp thoại hỏi; chọn không → bản ghi Cancelled. |
| TC-ACT-009 | P2 | FR-ACT-009 | **Sửa bản ghi và đổi kiểu.** Sửa bản ghi Completed; đổi Thời điểm → Khoảng thời gian. | Yêu cầu nhập trường còn thiếu trước khi lưu; Duration/Updated At cập nhật. |
| TC-ACT-010 | P2 | FR-ACT-010 | **Hủy bản ghi In Progress.** Hủy bản ghi In Progress; thử hủy bản ghi Completed. | Chuyển Cancelled, không có Duration; không hủy được bản ghi Completed. |

## Thùng rác (dùng chung) (`TRS`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-TRS-001 | P1 | FR-TRS-001, FR-TRS-003 | **Xóa và khôi phục nguyên trạng.** Xóa Event, Task (có con), Activity; khôi phục từng mục. | Mục trở lại đúng dữ liệu và trạng thái trước khi xóa (Task cha khôi phục kèm con). |
| TC-TRS-002 | P1 | FR-TRS-002 | **Tự xóa sau 90 ngày.** Mục có deleted_at = 89 ngày và 91 ngày trước. | Mục 89 ngày còn; mục 91 ngày bị xóa vĩnh viễn. |
| TC-TRS-003 | P2 | FR-TRS-004 | **Xóa vĩnh viễn thủ công.** Xóa vĩnh viễn một mục trong Thùng rác. | Mục biến mất, không khôi phục được. |
| TC-TRS-004 | P1 | FR-TRS-002 | **Tác vụ dọn Thùng rác chỉ xóa khi đã đẩy xóa lên Google.** Bản ghi có google_event_id, deleted_at > 90 ngày nhưng chưa đẩy xóa; kích hoạt tác vụ dọn (do ứng dụng gọi). | Bản ghi chưa đẩy xóa được giữ lại; bản ghi đã đẩy hoặc không có google_id bị xóa; tác vụ ghi log. |
| TC-TRS-005 | P2 | FR-TRS-001 | **Xóa không nhân đôi mục trong Thùng rác (cả StrictMode).** Xóa 1 Event và 1 Task cha có 3 con, dưới StrictMode và không StrictMode. | Mỗi mục xuất hiện đúng 1 lần trong Thùng rác (Event 1, Task+con 4). |

## Đồng bộ Google (`SYN`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-SYN-001 | P2 | FR-SYN-001 | **Liên kết nhiều tài khoản.** Liên kết 2 tài khoản Google. | Cả hai xuất hiện trong Cài đặt. |
| TC-SYN-002 | P1 | FR-SYN-002 | **Đồng bộ lần đầu theo khung thời gian.** Liên kết tài khoản có Event ở nhiều thời điểm. | Chỉ lấy Event từ 30 ngày trước đến 365 ngày sau ngày liên kết. |
| TC-SYN-003 | P2 | FR-SYN-003 | **Chọn tài khoản mặc định.** Đặt tài khoản mặc định ở Cài đặt; tạo Event mới. | Event mới vào Calendar "Chưa phân loại" của tài khoản mặc định. |
| TC-SYN-004 | P1 | FR-SYN-004 | **Đẩy tạo/sửa/xóa Event lên Google.** Tạo, sửa, xóa Event trong LichViet; kiểm tra Google. | Google phản ánh đúng; PATCH không làm mất trường Google mà LichViet không quản lý. |
| TC-SYN-005 | P1 | FR-SYN-005 | **Kéo thay đổi từ Google.** Sửa/xóa Event trên Google; chạy đồng bộ. | LichViet cập nhật tương ứng; token đồng bộ hết hạn (410) thì đồng bộ lại toàn bộ. |
| TC-SYN-006 | P2 | FR-SYN-006 | **Đồng bộ định kỳ và thủ công.** Chờ chu kỳ tự động; bấm làm mới thủ công. | Cả hai đều kích hoạt đồng bộ; hiển thị thời điểm đồng bộ gần nhất. |
| TC-SYN-007 | P1 | FR-SYN-007 | **Mất mạng.** Ngắt mạng. | Chỉ báo "Mất mạng" đỏ; có trang/thông báo offline; khi có mạng lại thì tự thử lại. |
| TC-SYN-008 | P1 | FR-SYN-008 | **Giới hạn đồng bộ.** Tạo chuỗi lặp "không giới hạn"; thêm 6 mốc nhắc; đồng bộ. | Chuỗi ≤ 730 lần; mốc thứ 6 bị chặn từ trước; không có khách mời/Meet/tệp đính kèm trên Google. |
| TC-SYN-009 | P1 | FR-SYN-009 | **Last-write-wins.** Sửa cùng một Event ở hai phía với Updated At khác nhau. | Bản có Updated At mới hơn được giữ; ghi log xung đột. |
| TC-SYN-010 | P1 | FR-SYN-010 | **Task đồng bộ ở mức ngày.** Task có hạn ngày+giờ; đồng bộ lên Google Tasks. | Google chỉ nhận ngày hạn; giờ hạn không bị đẩy. |
| TC-SYN-011 | P2 | FR-SYN-010 | **Không mất giờ hạn khi nhập từ Google.** Google gửi Task cùng ngày hạn, chưa đổi. | due_time của LichViet được giữ (không ghi đè NULL). |
| TC-SYN-012 | P2 | FR-SYN-011 | **Ánh xạ trạng thái Task.** Đồng bộ Task Incomplete, Overdue, Completed. | Theo quy tắc ánh xạ trạng thái (xem TODO.md). |
| TC-SYN-013 | P1 | FR-SYN-013 | **Ngắt liên kết tài khoản.** Ngắt liên kết tài khoản mặc định (còn 1 tài khoản khác); thử Hủy và Xác nhận. | Có hộp thoại; Hủy: không đổi; Xác nhận: Calendar+Event của tài khoản bị xóa khỏi LichViet, mặc định chuyển sang tài khoản còn lại; Google không bị xóa. |

## Cài đặt chung & đăng nhập (`SET`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-SET-001 | P1 | FR-SET-001 | **Chủ đề Light/Dark/System.** Chọn từng chủ đề; đổi theme hệ điều hành khi ở System; tải lại. | Giao diện đổi đúng; mặc định System; lựa chọn được giữ. |
| TC-SET-002 | P1 | FR-SET-002 | **Mặc định khu vực Việt Nam.** Mở app lần đầu (xóa dữ liệu). | Tiếng Việt, dd/MM/yyyy, 24 giờ, tuần bắt đầu Thứ Hai; không có tùy chọn đổi múi giờ. |
| TC-SET-003 | P1 | FR-SET-003, FR-SET-005 | **Đăng nhập/đăng xuất và chặn truy cập.** Gọi API dữ liệu khi chưa đăng nhập; đăng nhập; đăng xuất. | Chưa đăng nhập: 401; đăng nhập: truy cập được; đăng xuất: phiên bị hủy. |
| TC-SET-004 | P1 | FR-SET-003 | **Chống dò mật khẩu.** Đăng nhập sai 6 lần trong 15 phút từ một IP. | Từ lần thứ 6 bị khóa tạm theo quy tắc login_attempts. |
| TC-SET-005 | P2 | FR-SET-004 | **Đăng xuất giữ Activity In Progress.** Có Activity In Progress; đăng xuất, đăng nhập lại. | Bản ghi vẫn In Progress. |

## Đếm ngược (Countdown) (`CDN`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-CDN-001 | P1 | FR-CDN-001, FR-CDN-002 | **Mốc đích đếm ngược.** Task chỉ ngày; Task có giờ; Event cả ngày; Event có giờ. | Đích lần lượt: 00:00 ngày kế tiếp; đúng giờ hạn; 00:00 ngày diễn ra; đúng giờ bắt đầu (theo giờ VN). |
| TC-CDN-002 | P1 | FR-CDN-003, FR-CDN-005 | **Điều kiện hiển thị đếm ngược.** Task đã xong, Task con, Task không hạn, Event đã bắt đầu, Task quá hạn. | Chỉ Task chưa xong có hạn (kể cả quá hạn) và Event chưa bắt đầu xuất hiện; sắp theo thời gian. |
| TC-CDN-003 | P2 | FR-CDN-001 | **Định dạng đồng hồ.** 2 ngày 3 giờ 12 phút 45 giây; 5 giờ 7 phút 9 giây. | "2 ngày 03:12:45"; "05:07:09". |
| TC-CDN-004 | P1 | FR-CDN-004 | **Mục Đếm ngược ở Sidebar.** Mở mục Đếm ngược; chờ vài giây; bấm một mục. | Danh sách tự cập nhật mỗi giây; mỗi mục có tiêu đề, thời gian, loại; bấm mở chi tiết. |

## Yêu cầu giao diện bổ sung từ review (`UX`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-UX-001 | P2 | FR-UX-001, FR-UX-002 | **FAB và phím tắt.** Ở mục Lịch/Công việc/Hoạt động bấm N; bấm / và Ctrl+K; hover FAB. | N mở đúng form theo mục; / và Ctrl+K focus tìm kiếm; FAB mờ 0,3 khi hover nhưng bấm được. |
| TC-UX-002 | P2 | FR-UX-003 | **Chip đếm ngược trên top header.** Có Event/Task sắp tới. | Chip hiển thị mục sớm nhất dạng "N ngày hh:mm:ss", đổi mỗi giây. |
| TC-UX-003 | P2 | FR-UX-004, FR-UX-005 | **Chuông và chỉ báo mạng.** Bấm chuông; bấm biểu tượng wifi để giả lập mất mạng. | Popover liệt kê mục quá hạn/sắp tới; wifi đỏ "Mất mạng". |
| TC-UX-004 | P3 | FR-UX-006 | **Thứ tự biểu tượng top header.** Quan sát top header. | Từ trái sang phải: mất mạng, chủ đề, thông báo, thùng rác, hồ sơ, cài đặt. |
| TC-UX-005 | P2 | FR-UX-007 | **Drawer Sidebar.** Thu/mở Sidebar ở màn rộng và hẹp; Esc; bấm lớp phủ. | Trượt 250 ms; màn rộng đẩy nội dung và nhớ trạng thái; màn hẹp đóng bằng X/Esc/lớp phủ; mục đang chọn tô nền pastel. |
| TC-UX-006 | P3 | FR-UX-008 | **Số tuần và thứ.** Xem 13/12/2026. | "Tuần 50"; "Chủ nhật, 13/12/2026". |
| TC-UX-007 | P2 | FR-UX-009 | **Kéo-thả Event có hoàn tác.** Kéo Event sang giờ khác; bấm Hoàn tác trên snackbar. | Event đổi giờ; hoàn tác đưa về vị trí cũ. |
| TC-UX-008 | P3 | FR-UX-010, FR-UX-011, FR-UX-012 | **Bố cục Cài đặt, thanh cuộn, nhãn thừa.** Mở Cài đặt; thu hẹp màn hình ≤ 640px; cuộn các panel. | Sidebar nhóm trái/nội dung phải; header 2 hàng ở màn hẹp; không thấy thanh cuộn nhưng vẫn cuộn được; không có nhãn GMT+7. |

## Phi chức năng (`NFR`)

| Mã | Ưu tiên | Kiểm tra | Tình huống | Kết quả mong đợi |
|---|---|---|---|---|
| TC-NFR-001 | P1 | NFR-LOC-001 | **Tính toán giờ VN độc lập múi giờ máy.** Chạy kiểm tra logic với TZ=UTC và TZ=America/New_York. | Kết quả hạn Task/đếm ngược không đổi. |
| TC-NFR-002 | P2 | NFR-LOC-002, NFR-LOC-003 | **Rà soát chuỗi giao diện.** Duyệt mọi màn hình. | Chuỗi tiếng Việt; định dạng dd/MM/yyyy, 24 giờ; danh sách nhãn tiếng Anh còn lại được liệt kê. |
| TC-NFR-003 | P2 | NFR-PLT-001, NFR-PLT-003 | **Tương thích trình duyệt.** Chạy luồng chính trên Chrome, Edge, Firefox, Safari. | Không lỗi chức năng/bố cục nghiêm trọng. |
| TC-NFR-004 | P2 | NFR-PLT-002 | **Responsive.** Chụp màn hình ở 320, 640, 1024, 1440 px. | Không tràn ngang; header 2 hàng ở màn hẹp; mọi nút bấm được. |
| TC-NFR-005 | P2 | NFR-UX-001, NFR-UX-002, NFR-UX-004 | **Chuyển động, bo góc, chủ đề, thanh cuộn.** Quan sát transition, đổi chủ đề, cuộn panel. | 250 ms; 8 px; đổi theme tức thời; không thấy thanh cuộn. |
| TC-NFR-006 | P3 | NFR-UX-003 | **Giảm chuyển động.** Bật prefers-reduced-motion. | Không còn hiệu ứng trượt/chuyển. |
| TC-NFR-007 | P2 | NFR-A11Y-001, NFR-A11Y-003 | **Bàn phím và focus.** Duyệt bằng Tab; mở/đóng hộp thoại bằng Esc. | Focus nhìn thấy; thao tác chính làm được không cần chuột. |
| TC-NFR-008 | P2 | NFR-A11Y-002 | **Tương phản màu.** Tính tỉ lệ tương phản cho cặp chữ/nền trong DESIGN.md. | Chữ thường ≥ 4,5:1 — xem bảng trong DESIGN.md. |
| TC-NFR-009 | P3 | NFR-PERF-001, NFR-PERF-003 | **Hiệu năng giao diện.** Nạp 500 Event; chuyển Ngày/Tuần/Tháng; để đếm ngược chạy 5 phút. | ≤ 200 ms mỗi lần chuyển; CPU nhàn rỗi thấp. |
| TC-NFR-010 | P3 | NFR-PERF-002 | **Tải lần đầu.** Lighthouse bản production, mạng 4G nhanh. | LCP ≤ 2,5 s. |
| TC-NFR-011 | P2 | NFR-PERF-004 | **Hiệu năng API khoảng xem.** Nạp 5 000 Event (có chuỗi lặp); gọi 100 lần. | p95 ≤ 500 ms. |
| TC-NFR-012 | P1 | NFR-SEC-001, NFR-SEC-004 | **Kiểm soát truy cập và đầu vào.** Gọi mọi endpoint không phiên; gửi dữ liệu sai kiểu/quá dài/SQL injection. | 401 khi chưa đăng nhập; 422 khi dữ liệu sai; không lộ lỗi SQL. |
| TC-NFR-013 | P1 | NFR-SEC-002, NFR-SEC-003 | **Khóa đăng nhập và cờ cookie.** Đăng nhập sai liên tiếp; kiểm tra header Set-Cookie. | Khóa tạm sau 5 lần/15 phút; cookie có HttpOnly, Secure, SameSite=Lax. |
| TC-NFR-014 | P1 | NFR-DATA-001 | **Tác vụ dọn Thùng rác.** Xem TC-TRS-004. | Như TC-TRS-004. |
| TC-NFR-015 | P1 | NFR-DATA-002, NFR-DATA-003 | **Chạy schema.sql trên MySQL 8 và MariaDB 10.2+.** Chạy schema; thử vi phạm từng CHECK/FK. | Tạo bảng thành công; CHECK bị thực thi (MySQL ≥ 8.0.16) hoặc được PHP chặn. |
| TC-NFR-016 | P2 | NFR-DATA-004 | **Di chuyển dữ liệu localStorage.** Nạp dữ liệu khóa cũ (v1) vào bản mới. | Dữ liệu được đọc an toàn; cấu trúc sai không làm sập app. |
| TC-NFR-017 | P1 | NFR-SYNC-001, NFR-SYNC-002 | **syncToken, etag, PATCH.** Làm token hết hạn (410); sửa đồng thời; kiểm tra trường Google còn lại. | Đồng bộ lại toàn bộ; xung đột etag được xử lý; không mất trường. |
| TC-NFR-018 | P2 | NFR-SYNC-003 | **Thử lại khi lỗi.** Ngắt mạng giữa lúc đồng bộ rồi bật lại. | Thử lại, không mất/lặp dữ liệu. |
| TC-NFR-019 | P2 | NFR-MNT-001, NFR-MNT-002 | **Build và token.** npm run tokens && git diff; npm run build. | Không diff; build thành công. |
| TC-NFR-020 | P3 | NFR-MNT-003 | **Truy vết.** Chạy script kiểm truy vết (nếu có) hoặc rà ma trận. | Mọi story có FR, mọi FR có TC. |
| TC-NFR-021 | P2 | NFR-HOST-001 | **Kiểm chứng hạn chế hosting.** Thử trên InfinityFree: gọi Google API từ PHP, cron, phiên bản MySQL. | Ghi kết quả vào Test-Report. |

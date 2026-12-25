# User Stories

> **Cập nhật:** 24/12/2026 · **Liên quan:** [FR](FR.md) · [Test Cases](../07-testing/Test-Cases.md)

**Mục lục**
<!-- toc -->
- [Các nhóm](#các-nhóm)
- [Quản lý Calendar (`CAL`)](#quản-lý-calendar-cal)
- [Quản lý Event (`EVT`)](#quản-lý-event-evt)
- [Nhắc (Reminder) (`REM`)](#nhắc-reminder-rem)
- [Hiển thị lịch (`DSP`)](#hiển-thị-lịch-dsp)
- [Quản lý Task (`TSK`)](#quản-lý-task-tsk)
- [Ghi nhận hoạt động (Activity) (`ACT`)](#ghi-nhận-hoạt-động-activity-act)
- [Đồng bộ Google (`SYN`)](#đồng-bộ-google-syn)
- [Cài đặt chung & đăng nhập (`SET`)](#cài-đặt-chung--đăng-nhập-set)
- [Đếm ngược (Countdown) (`CDN`)](#đếm-ngược-countdown-cdn)
<!-- /toc -->

Yêu cầu của người dùng, viết theo dạng **Là** … **tôi muốn** … **để** …, kèm tiêu chí chấp nhận. Có 51 story, chia 9 nhóm. Mỗi story có mã riêng (`CAL-01`…) để các tài liệu khác trỏ tới. Việc chưa làm xem [TODO.md](../01-project/TODO.md).

Múi giờ cố định: **Asia/Ho_Chi_Minh (UTC+07:00)**.

## Các nhóm

| Nhóm | Mã | Số story |
|---|---|---:|
| Quản lý Calendar | `CAL` | 3 |
| Quản lý Event | `EVT` | 7 |
| Nhắc (Reminder) | `REM` | 6 |
| Hiển thị lịch | `DSP` | 9 |
| Quản lý Task | `TSK` | 7 |
| Ghi nhận hoạt động (Activity) | `ACT` | 7 |
| Đồng bộ Google | `SYN` | 7 |
| Cài đặt chung & đăng nhập | `SET` | 3 |
| Đếm ngược (Countdown) | `CDN` | 2 |

---

## Quản lý Calendar (`CAL`)

### CAL-01. Tạo và quản lý Calendar

**Là** người dùng, **tôi muốn** tạo và quản lý Calendar, **để** nhóm các Event theo mục đích sử dụng.

**Tiêu chí chấp nhận:**
- Tạo được Calendar với tên hiển thị, mô tả, màu sắc và tài khoản Google liên kết.
- Sửa được thông tin Calendar; hệ thống ghi nhận thời điểm tạo và cập nhật.
- Mỗi Event thuộc đúng một Calendar.
- Có thể có nhiều Calendar, mỗi Calendar gắn với một tài khoản Google (khác nhau nếu cần).

### CAL-02. Bật/ẩn Calendar

**Là** người dùng, **tôi muốn** bật hoặc ẩn Calendar, **để** chỉ xem những lịch tôi quan tâm.

**Tiêu chí chấp nhận:**
- Bật/ẩn được Calendar từ danh sách Calendar.
- Calendar bị ẩn: Event của Calendar đó không hiển thị trên lưới lịch.
- Ẩn Calendar không xóa Calendar hay Event. Bật lại thì Event hiển thị đầy đủ như trước.

### CAL-03. Xóa Calendar

**Là** người dùng, **tôi muốn** xóa Calendar không còn dùng, **để** lịch của tôi gọn gàng hơn.

**Tiêu chí chấp nhận:**
- Xóa Calendar có hộp thoại xác nhận trước khi thực hiện.
- Event bên trong Calendar được đưa vào Thùng rác, quy tắc như EVT-07.
- Xóa Calendar trong LichViet không xóa gì trên tài khoản Google.

---

## Quản lý Event (`EVT`)

### EVT-01. Tạo và quản lý Event

**Là** người dùng, **tôi muốn** tạo và quản lý Event, **để** ghi nhận các sự kiện trong lịch.

**Tiêu chí chấp nhận:**
- Nhập được: tiêu đề, mô tả, địa điểm, Calendar, thời gian bắt đầu, thời gian kết thúc, cả ngày (checkbox), trạng thái Bận/Rảnh, tài khoản Google liên quan và mốc nhắc.
- Event chỉ thuộc một Calendar. Nếu không chọn, Event vào Calendar "Chưa phân loại" của tài khoản mặc định (xem SYN-06).
- Hệ thống tự ghi nhận thời gian tạo và cập nhật.
- Sửa và xóa Event được.
- Không có khách mời, Meet, tệp đính kèm, chia sẻ/phân quyền Calendar, hay thông báo web/email.

### EVT-02. Event có giờ

**Là** người dùng, **tôi muốn** tạo Event có giờ bắt đầu và kết thúc, **để** biết chính xác sự kiện diễn ra lúc nào.

**Tiêu chí chấp nhận:**
- Nhập được giờ bắt đầu và giờ kết thúc.
- Event hiển thị đúng khung giờ tương ứng trên lưới ngày/tuần.
- Mốc nhắc mặc định là 10 phút trước giờ bắt đầu (xem REM-02).

### EVT-03. Event cả ngày

**Là** người dùng, **tôi muốn** tạo Event cả ngày, **để** ghi nhận việc diễn ra trong suốt một ngày mà không cần chọn giờ.

**Tiêu chí chấp nhận:**
- Chọn checkbox "Cả ngày" thì chỉ nhập ngày, không nhập giờ.
- Event cả ngày hiển thị ở khu vực cả ngày trên lưới lịch.
- Mốc nhắc mặc định là 09:00 ngày hôm trước (xem REM-03).

### EVT-04. Event nhiều ngày

**Là** người dùng, **tôi muốn** tạo Event kéo dài nhiều ngày, **để** thể hiện đúng khoảng thời gian của sự kiện.

**Tiêu chí chấp nhận:**
- Event nhiều ngày hiển thị liên tục trên tất cả các ngày trong khoảng.
- Với Event cả ngày, ngày kết thúc là ngày cuối, tính cả ngày đó: Event kết thúc "12/12" hiển thị đến hết 12/12 và ngày 12/12 tính vào thời lượng.

### EVT-05. Event lặp

**Là** người dùng, **tôi muốn** thiết lập Event lặp, **để** không phải tạo lại các sự kiện định kỳ.

**Tiêu chí chấp nhận:**
- Lặp được theo ngày, tuần, tháng hoặc năm.
- Tùy chỉnh được khoảng cách lặp, ngày trong tuần hoặc ngày trong tháng.
- Kết thúc: không giới hạn, đến một ngày, hoặc sau số lần đã chọn.
- Dù chọn "không giới hạn", chuỗi tối đa 730 lần. Giao diện hiển thị ngày kết thúc thực tế của chuỗi.
- Hệ thống chỉ tạo các lần xuất hiện trong khoảng thời gian đang xem, không tạo sẵn toàn bộ.

### EVT-06. Chỉnh sửa Event lặp

**Là** người dùng, **tôi muốn** chọn phạm vi khi sửa Event lặp, **để** chỉ thay đổi đúng các lần cần thiết.

**Tiêu chí chấp nhận:**
- Khi sửa Event lặp, người dùng chọn một trong ba phạm vi: *Chỉ lần này*, *Lần này và các lần sau*, *Toàn bộ chuỗi*.
- *Chỉ lần này*: chỉ lần được chọn thay đổi; các lần khác giữ nguyên.
- *Lần này và các lần sau*: các lần trước lần được chọn giữ nguyên; từ lần được chọn trở đi, Event mang thông tin mới.
- *Toàn bộ chuỗi*: quy tắc lặp và nội dung của toàn chuỗi được cập nhật.

### EVT-07. Xóa Event và Event lặp

**Là** người dùng, **tôi muốn** xóa Event hoặc một phần chuỗi lặp, **để** loại bỏ những sự kiện không còn cần.

**Tiêu chí chấp nhận:**
- *Chỉ lần này*: lần được chọn biến mất; các lần khác giữ nguyên.
- *Lần này và các lần sau*: từ lần được chọn trở đi biến mất; các lần trước giữ nguyên.
- *Toàn bộ chuỗi*: chuỗi và các ngoại lệ của nó được đưa vào Thùng rác.
- Event trong Thùng rác được giữ tối đa 90 ngày, khôi phục nguyên trạng được, sau đó tự xóa vĩnh viễn; người dùng cũng xóa vĩnh viễn thủ công được.

---

## Nhắc (Reminder) (`REM`)

### REM-01. Kênh nhắc

**Là** người dùng, **tôi muốn** được nhắc trước khi Event diễn ra hoặc Task đến hạn, **để** không bỏ lỡ.

**Tiêu chí chấp nhận:**
- LichViet chỉ lưu quy tắc nhắc (nhắc khi nào); LichViet không tự gửi thông báo cho Event.
- Thông báo Event thực tế hiển thị trên app Google Calendar trên điện thoại, nhờ đồng bộ hai chiều.
- Nhắc Task hiển thị trong LichViet khi người dùng mở app (xem REM-06).
- Không có thông báo web hoặc email.

### REM-02. Nhắc mặc định cho Event có giờ

**Là** người dùng, **tôi muốn** Event có giờ được nhắc sẵn, **để** không phải cài đặt mỗi lần tạo.

**Tiêu chí chấp nhận:**
- Khi tạo Event có giờ, mốc nhắc mặc định "10 phút trước giờ bắt đầu" được điền sẵn.
- Người dùng đổi được thời điểm, thêm mốc khác hoặc chọn "Không nhắc".
- Đổi giá trị mặc định trong Cài đặt chỉ áp dụng cho Event tạo sau đó; Event cũ giữ nguyên.
- Thời điểm nhắc = giờ bắt đầu − khoảng nhắc. Ví dụ: Event 14:00, nhắc trước 30 phút → nhắc lúc 13:30.

### REM-03. Nhắc mặc định cho Event cả ngày

**Là** người dùng, **tôi muốn** Event cả ngày có mốc nhắc riêng, **để** được nhắc vào buổi sáng.

**Tiêu chí chấp nhận:**
- Cấu hình nhắc cho Event cả ngày tách biệt với Event có giờ.
- Mặc định nhắc lúc 09:00 ngày hôm trước, theo Asia/Ho_Chi_Minh.
- Trên từng Event, người dùng đổi được thời điểm nhắc hoặc chọn "Không nhắc".

### REM-04. Nhiều mốc nhắc cho một Event

**Là** người dùng, **tôi muốn** thêm nhiều mốc nhắc cho một Event, **để** được nhắc nhiều lần.

**Tiêu chí chấp nhận:**
- Thêm được tối đa 5 mốc tùy chỉnh cho mỗi Event.
- Mỗi mốc nằm trong khoảng 0 đến 40320 phút (4 tuần) trước giờ bắt đầu.
- Giá trị ngoài khoảng bị từ chối và có thông báo rõ ràng.

### REM-05. Nhắc cho Event lặp

**Là** người dùng, **tôi muốn** Event lặp được nhắc đúng cho từng lần xuất hiện, **để** không bỏ lỡ lần nào.

**Tiêu chí chấp nhận:**
- Mỗi lần xuất hiện có mốc nhắc theo quy tắc của chuỗi.
- Lần đã đổi giờ (ngoại lệ) được nhắc theo giờ thực tế của lần đó.
- Lần đã bị xóa hoặc loại trừ không có mốc nhắc.
- Khi sửa chuỗi hoặc ngoại lệ, các mốc nhắc liên quan được tính lại.
- Không tạo sẵn mốc nhắc cho vô hạn lần trong tương lai.

### REM-06. Nhắc cho Task

**Là** người dùng, **tôi muốn** được nhắc khi Task đến hạn, **để** hoàn thành đúng hạn.

**Tiêu chí chấp nhận:**
- Task có hạn ngày và giờ: nhắc đúng thời điểm hạn.
- Task chỉ có ngày hạn: nhắc lúc 09:00 ngày đến hạn, theo Asia/Ho_Chi_Minh.
- Task không có hạn: không có nhắc đến hạn.
- Nhắc Task hiển thị trong LichViet khi người dùng mở app.
- Khi hoàn thành Task: hủy các mốc nhắc chưa đến thời điểm gửi.
- Khi bỏ hoàn thành: tính lại mốc nhắc theo hạn hiện tại.
- Nhắc theo giờ hạn của Task không hiển thị được trên app Google Calendar trên điện thoại (Google chỉ lưu ngày hạn).

---

## Hiển thị lịch (`DSP`)

### DSP-01. Chế độ Day

**Là** người dùng, **tôi muốn** xem một ngày theo từng giờ, **để** nắm chi tiết lịch trong ngày.

**Tiêu chí chấp nhận:**
- Hiển thị một ngày với dòng thời gian chia theo giờ.
- Event có giờ đặt đúng vị trí; Event cả ngày nằm ở khu vực riêng; Event kéo dài nhiều giờ hiển thị đúng độ dài.
- Các Event trùng giờ đều hiển thị và người dùng chọn được từng Event.

### DSP-02. Chế độ Week

**Là** người dùng, **tôi muốn** xem các ngày trong tuần, **để** sắp xếp lịch tuần.

**Tiêu chí chấp nhận:**
- Hiển thị 7 ngày, bắt đầu từ ngày bắt đầu tuần trong Cài đặt (mặc định Thứ Hai).
- Dòng thời gian chia theo giờ, có khu vực "Cả ngày" riêng.
- Event nhiều giờ và Event trùng giờ hiển thị đúng.

### DSP-03. Chế độ Month

**Là** người dùng, **tôi muốn** xem lưới ngày trong tháng, **để** nắm tổng quan.

**Tiêu chí chấp nhận:**
- Mỗi ô ngày hiển thị các Event của ngày đó.
- Event kéo dài nhiều ngày hiển thị liên tục qua các ô thuộc khoảng thời gian.
- Ngày có nhiều Event: người dùng xem được tất cả Event của ngày đó.
- Có nút chuyển sang tháng trước và tháng sau.

### DSP-04. Chế độ Year

**Là** người dùng, **tôi muốn** xem tổng quan 12 tháng, **để** biết những ngày nào có Event.

**Tiêu chí chấp nhận:**
- Hiển thị đủ 12 tháng trong một màn hình.
- Các ngày có Event được đánh dấu.
- Chọn một ngày sẽ chuyển sang chế độ xem chi tiết của ngày đó.

### DSP-05. Chế độ Schedule

**Là** người dùng, **tôi muốn** xem Event dưới dạng danh sách theo thời gian, **để** theo dõi lần lượt các việc sắp tới.

**Tiêu chí chấp nhận:**
- Event được sắp theo thứ tự thời gian và nhóm theo ngày.
- Event cả ngày và Event nhiều ngày hiển thị đúng vị trí trong danh sách.
- Chỉ tải các Event trong khoảng thời gian đang xem.

### DSP-06. Điều hướng thời gian

**Là** người dùng, **tôi muốn** di chuyển nhanh giữa các khoảng thời gian, **để** xem đúng ngày hoặc tuần cần tra cứu.

**Tiêu chí chấp nhận:**
- Nút *Today* đưa lịch về ngày hiện tại.
- Nút trước/sau chuyển khoảng thời gian theo chế độ đang xem.
- Chọn được ngày bằng Date Picker hoặc Mini Calendar.
- Chuyển được giữa năm chế độ xem.
- Ngày hiện tại được làm nổi bật trên lịch; ngày và tuần đang xem được làm nổi bật trên Mini Calendar.
- Chế độ xem mặc định được lưu theo tài khoản và mở lại đúng ở lần sau.

### DSP-07. Chế độ xem mặc định và tuần

**Là** người dùng, **tôi muốn** chọn chế độ xem mặc định và cách hiển thị tuần, **để** lịch mở ra đúng với thói quen của tôi.

**Tiêu chí chấp nhận:**
- Chọn được chế độ xem mặc định trong năm chế độ.
- Chọn được ngày bắt đầu tuần (mặc định Thứ Hai).
- Bật/tắt hiển thị cuối tuần.

### DSP-08. Định dạng ngày và giờ

**Là** người dùng, **tôi muốn** lịch hiển thị ngày và giờ theo cách quen thuộc của tôi, **để** đọc lịch nhanh hơn.

**Tiêu chí chấp nhận:**
- Chọn được định dạng giờ 12 hoặc 24 giờ (mặc định 24 giờ).
- Định dạng ngày mặc định dd/MM/yyyy.
- Múi giờ cố định Asia/Ho_Chi_Minh, không cho phép đổi.
- Không hiển thị nhãn thừa như "GMT+7" vì ứng dụng dành cho người Việt.

### DSP-09. Bật/tắt lớp Task trên lịch

**Là** người dùng, **tôi muốn** bật hoặc tắt hiển thị Task trên lịch, **để** lịch chỉ hiện những gì tôi cần xem lúc đó.

**Tiêu chí chấp nhận:**
- Bật lớp Task thì Task có hạn hiển thị trên lịch.
- Tắt lớp Task thì Task không hiển thị trên lịch; Task vẫn còn nguyên trong danh sách Task.

---

## Quản lý Task (`TSK`)

### TSK-01. Tạo và quản lý Task

**Là** người dùng, **tôi muốn** tạo và quản lý Task, **để** ghi nhận, mô tả và theo dõi các công việc cần làm.

**Tiêu chí chấp nhận:**
- Chỉ tiêu đề là bắt buộc. Mô tả, màu sắc, hạn hoàn thành và Task con là thông tin bổ sung.
- Mỗi Task có ID riêng.
- Hệ thống tự ghi nhận thời gian tạo, thời gian cập nhật và thời gian hoàn thành thực tế.
- Sửa được mọi thông tin của Task.

### TSK-02. Quản lý hạn hoàn thành

**Là** người dùng, **tôi muốn** đặt hạn hoàn thành cho Task, **để** quản lý thời hạn công việc.

**Tiêu chí chấp nhận:**
- Chọn được hạn chỉ là ngày, hoặc ngày kèm giờ.
- Task chỉ có ngày: quá hạn từ ngày tiếp theo. Ví dụ: hạn 10/12 → quá hạn từ 11/12.
- Task có ngày và giờ: quá hạn khi thời điểm hiện tại vượt quá hạn.
- Giao diện cho người dùng phân biệt được hai loại hạn.

### TSK-03. Quản lý trạng thái Task

**Là** người dùng, **tôi muốn** thay đổi trạng thái Task, **để** theo dõi tiến độ công việc.

**Tiêu chí chấp nhận:**
- Có ba trạng thái: *Incomplete* (chưa hoàn thành), *Overdue* (quá hạn), *Completed* (đã hoàn thành).
- Task chưa hoàn thành và chưa quá hạn → *Incomplete*. Chưa hoàn thành và đã quá hạn → *Overdue*.
- Khi hoàn thành (từ *Incomplete* hoặc *Overdue*) → *Completed*, hệ thống ghi nhận thời gian hoàn thành thực tế.
- Người dùng sửa được thời gian hoàn thành thực tế.
- Chuyển từ *Completed* về *Incomplete* → xóa thời gian hoàn thành thực tế.
- Khi đổi hạn, trạng thái được xác định lại theo thời điểm hiện tại. Ví dụ: Task *Overdue* được gia hạn sang tương lai → *Incomplete*.

### TSK-04. Quản lý Task con

**Là** người dùng, **tôi muốn** chia một Task thành các Task con, **để** quản lý công việc chi tiết hơn.

**Tiêu chí chấp nhận:**
- Chỉ có một cấp: Task cha → Task con.
- Task cha có Task con hiển thị tiến độ = số Task con đã hoàn thành ÷ tổng số Task con × 100%.
- Task cha không có Task con: không hiển thị tiến độ.
- Trạng thái Task cha do người dùng quyết định, không tự đổi theo Task con.

### TSK-05. Xóa Task

**Là** người dùng, **tôi muốn** xóa Task không còn cần, **để** giữ danh sách gọn gàng.

**Tiêu chí chấp nhận:**
- Xóa Task cha có Task con: hiển thị hộp thoại xác nhận.
- Chọn *Yes*: đưa Task cha và toàn bộ Task con vào Thùng rác.
- Chọn *No*: hủy thao tác, không thay đổi gì.
- Task trong Thùng rác được giữ tối đa 90 ngày, khôi phục nguyên trạng được, sau đó tự xóa vĩnh viễn; người dùng cũng xóa vĩnh viễn thủ công được.

### TSK-06. Task con (chi tiết tương tác)

**Là** người dùng, **tôi muốn** mở rộng, thu gọn và thao tác trực tiếp với danh sách Task con trên Task cha, **để** theo dõi và cập nhật từng bước công việc nhanh chóng.

**Tiêu chí chấp nhận:**
- Task cha hiển thị danh sách Task con, cho phép mở rộng hoặc thu gọn.
- Mỗi Task con có tiêu đề và trạng thái hoàn thành.
- Hỗ trợ tạo, sửa, xóa và đổi trạng thái từng Task con.
- Tiến độ của Task cha tính theo số Task con đã xong trên tổng số Task con.
- Chỉ hỗ trợ một cấp, không có Task cháu.

### TSK-07. Chế độ xem Task

**Là** người dùng, **tôi muốn** chuyển đổi giữa chế độ Danh sách và Ma trận Eisenhower, **để** vừa xem theo thứ tự vừa ưu tiên việc quan trọng và khẩn cấp.

**Tiêu chí chấp nhận:**
- Hai chế độ xem là *Danh sách* và *Eisenhower Matrix*; chuyển qua lại không làm thay đổi dữ liệu.
- Ma trận gồm 4 nhóm: *Quan trọng & Khẩn cấp*, *Quan trọng & Không khẩn cấp*, *Không quan trọng & Khẩn cấp*, *Không quan trọng & Không khẩn cấp*.
- Hai thuộc tính *Quan trọng* và *Khẩn cấp* do người dùng tự đánh dấu trên từng Task.
- Chế độ xem được giữ lại khi chuyển màn hình hoặc mở lại ứng dụng.

---

## Ghi nhận hoạt động (Activity) (`ACT`)

### ACT-01. Tạo bản ghi hoạt động

**Là** người dùng, **tôi muốn** tạo bản ghi hoạt động, **để** lưu lại những hoạt động đã hoặc đang diễn ra.

**Tiêu chí chấp nhận:**
- Thông tin bản ghi: tên hoạt động (bắt buộc), kiểu thời gian (bắt buộc: *Thời điểm* hoặc *Khoảng thời gian*), ngày (bắt buộc), giờ bắt đầu (bắt buộc với Khoảng thời gian), ngày/giờ kết thúc (dùng với Khoảng thời gian), ghi chú (tùy chọn).
- Hệ thống tự gán ID và ghi nhận thời gian tạo, cập nhật.

### ACT-02. Ghi nhận theo kiểu Thời điểm

**Là** người dùng, **tôi muốn** ghi nhận một hoạt động tại một thời điểm, **để** lưu lại việc đã xảy ra.

**Tiêu chí chấp nhận:**
- Nhập được ngày; giờ là tùy chọn.
- Không nhập giờ thì giờ được lưu trống.
- Bản ghi kiểu Thời điểm không có thời lượng (Duration).
- Bản ghi kiểu Thời điểm không có trạng thái.

### ACT-03. Ghi nhận theo kiểu Khoảng thời gian

**Là** người dùng, **tôi muốn** ghi nhận hoạt động theo khoảng thời gian, **để** biết mình đã dành bao lâu cho việc đó.

**Tiêu chí chấp nhận:**
- *Bắt đầu trước:* nhập tên, ngày và giờ bắt đầu → bản ghi ở trạng thái *In Progress*.
- *Ghi đủ một lần:* nhập thời điểm bắt đầu và kết thúc → bản ghi ở trạng thái *Completed*.
- Giờ kết thúc không được trước giờ bắt đầu. Nếu nhập sai, hệ thống báo lỗi và không lưu.
- Thời lượng (Duration) tự tính = giờ kết thúc − giờ bắt đầu.
- Được phép nhập giờ kết thúc trong quá khứ (khi người dùng quên kết thúc đúng lúc).

### ACT-04. Tiếp tục ghi nhận hoạt động

**Là** người dùng, **tôi muốn** tiếp tục các hoạt động đang ghi nhận dở, **để** không mất dữ liệu.

**Tiêu chí chấp nhận:**
- Có thể có nhiều bản ghi *In Progress* cùng lúc.
- Đóng ứng dụng hoặc đăng xuất: bản ghi vẫn ở trạng thái *In Progress*.
- Mở lại ứng dụng: hệ thống hỏi người dùng có muốn tiếp tục ghi nhận không.
- Chọn *không tiếp tục*: bản ghi chuyển sang *Cancelled*.

### ACT-05. Chỉnh sửa bản ghi hoạt động

**Là** người dùng, **tôi muốn** chỉnh sửa bản ghi, **để** thông tin luôn chính xác.

**Tiêu chí chấp nhận:**
- Sửa được mọi thông tin, kể cả bản ghi *Completed*.
- Chuyển được giữa *Thời điểm* và *Khoảng thời gian*. Khi chuyển, hệ thống yêu cầu nhập các trường thời gian còn thiếu trước khi lưu.
- Sau khi sửa, kiểm tra thời gian: với Khoảng thời gian, giờ kết thúc ≥ giờ bắt đầu.
- Thời lượng và thời gian cập nhật tự động thay đổi khi dữ liệu thay đổi.

### ACT-06. Hủy bản ghi đang ghi nhận

**Là** người dùng, **tôi muốn** hủy hoạt động không còn tiếp tục, **để** không ghi nhận một hoạt động đã bỏ dở như là đã hoàn thành.

**Tiêu chí chấp nhận:**
- Chỉ bản ghi *In Progress* mới hủy được, chuyển sang *Cancelled*.
- Bản ghi *Cancelled* không có thời lượng.
- Bản ghi *Cancelled* không được tính vào thống kê hoàn thành.

### ACT-07. Xóa và quản lý Thùng rác

**Là** người dùng, **tôi muốn** xóa và khôi phục bản ghi hoạt động khi cần, **để** tránh mất dữ liệu do thao tác nhầm.

**Tiêu chí chấp nhận:**
- Xóa bản ghi sẽ đưa bản ghi vào Thùng rác.
- Bản ghi trong Thùng rác được giữ tối đa 90 ngày, sau đó tự động xóa vĩnh viễn.
- Khôi phục bản ghi nguyên trạng, gồm dữ liệu và trạng thái trước khi xóa.
- Người dùng xóa vĩnh viễn thủ công được từ Thùng rác.

**Quy tắc trạng thái:**

| Trạng thái | Điều kiện |
| --- | --- |
| In Progress | Có giờ bắt đầu, chưa có giờ kết thúc. |
| Completed | Có giờ bắt đầu và giờ kết thúc hợp lệ. |
| Cancelled | Người dùng chủ động hủy bản ghi đang In Progress, hoặc chọn không tiếp tục khi mở lại app. |

Trạng thái *Completed* được xác định từ dữ liệu thời gian, không do người dùng chọn thủ công. Bản ghi kiểu *Thời điểm* không có trạng thái.

---

## Đồng bộ Google (`SYN`)

### SYN-01. Liên kết tài khoản Google

**Là** người dùng, **tôi muốn** liên kết một hoặc nhiều tài khoản Google, **để** đồng bộ lịch và công việc.

**Tiêu chí chấp nhận:**
- Liên kết được nhiều tài khoản Google.
- Mỗi Calendar gắn với đúng một tài khoản.
- Sau khi liên kết, đồng bộ toàn bộ Calendar của tài khoản đó, lấy dữ liệu từ 30 ngày trước đến 365 ngày sau ngày liên kết.
- Trong Cài đặt, người dùng chọn được tài khoản mặc định cho Event mới.

### SYN-02. Đồng bộ hai chiều Event

**Là** người dùng, **tôi muốn** Event đồng bộ hai chiều với Google Calendar, **để** thay đổi ở đâu cũng được cập nhật ở nơi còn lại.

**Tiêu chí chấp nhận:**
- Tạo, sửa, xóa Event trên LichViet được đẩy lên Google.
- Thay đổi Event trên Google được kéo về LichViet.
- Đồng bộ chạy định kỳ tự động; người dùng có thể làm mới thủ công. *(Chưa chốt: chu kỳ cụ thể.)*
- Khi lỗi hoặc mất mạng: hệ thống thử lại; người dùng có thể làm mới thủ công; khi không có mạng, hiển thị trang thông báo offline.

### SYN-03. Giới hạn khi đồng bộ Event

**Là** người dùng, **tôi muốn** biết rõ giới hạn đồng bộ của Event lặp và mốc nhắc, **để** không bất ngờ khi Event bị thiếu trên một phía.

**Tiêu chí chấp nhận:**
- Event lặp tối đa 730 lần xuất hiện trong mỗi chuỗi.
- Mốc nhắc của Event tối đa 5 mốc, mỗi mốc từ 0 đến 40320 phút trước giờ bắt đầu.
- Việc nhắc thực tế do app Google Calendar trên điện thoại thực hiện; LichViet không tự gửi thông báo.
- Không đồng bộ khách mời, Meet, tệp đính kèm.

### SYN-04. Giải quyết xung đột

**Là** người dùng, **tôi muốn** hệ thống tự xử lý khi cùng một mục bị sửa ở cả hai phía, **để** dữ liệu hai bên luôn nhất quán mà tôi không phải xử lý thủ công.

**Tiêu chí chấp nhận:**
- Khi cùng một Event hoặc Task bị sửa ở cả hai phía, bản có thời gian cập nhật (Updated At) mới hơn sẽ được giữ.
- Quy tắc này áp dụng cho cả Event và Task.
- *Lưu ý:* nếu đồng hồ hai phía lệch nhau, hệ thống có thể chọn nhầm bản.

### SYN-05. Đồng bộ Task với Google Tasks

**Là** người dùng, **tôi muốn** Task đồng bộ hai chiều với Google Tasks, **để** công việc nhất quán giữa LichViet và Google.

**Tiêu chí chấp nhận:**
- Task chỉ đồng bộ ở mức ngày hạn, vì Google chỉ lưu ngày.
- Giờ hạn là thông tin riêng của LichViet, không đẩy sang Google.
- Nếu Google chỉ gửi ngày hạn mà không gửi giờ, giờ hạn riêng của LichViet luôn được giữ nguyên.
- Nhắc theo giờ hạn của Task không hiển thị được trên app Google Calendar trên điện thoại.
- Ánh xạ trạng thái: *Incomplete* → "chưa làm" bên Google; *Overdue* và *Completed* → "đã làm" bên Google (đã chốt 18/12/2026).

### SYN-06. Calendar mặc định

**Là** người dùng, **tôi muốn** Event mới được lưu vào Calendar mặc định, **để** tạo Event nhanh mà chưa cần phân loại.

**Tiêu chí chấp nhận:**
- Mỗi tài khoản Google được liên kết có một Calendar mặc định tên "Chưa phân loại".
- Event mới không chọn Calendar sẽ vào "Chưa phân loại" của tài khoản mặc định (chọn trong Cài đặt).
- Nếu người dùng chọn Calendar khác, Event vào Calendar đó.

### SYN-07. Ngắt liên kết tài khoản

**Là** người dùng, **tôi muốn** ngắt liên kết một tài khoản Google, **để** ngừng đồng bộ và dọn dữ liệu của tài khoản không còn dùng.

**Tiêu chí chấp nhận:**
- Hiển thị hộp thoại xác nhận trước khi ngắt liên kết.
- Khi xác nhận, toàn bộ Calendar và Event của tài khoản đó bị xóa khỏi LichViet.
- Không xóa gì trên tài khoản Google.
- Chọn hủy: không có thay đổi nào.
- Nếu tài khoản bị ngắt là tài khoản mặc định, hệ thống tự chuyển mặc định sang tài khoản còn lại.

---

## Cài đặt chung & đăng nhập (`SET`)

### SET-01. Chủ đề giao diện

**Là** người dùng, **tôi muốn** chọn chủ đề sáng, tối hoặc theo hệ thống, **để** giao diện dễ nhìn trong mọi điều kiện ánh sáng.

**Tiêu chí chấp nhận:**
- Chọn được một trong ba chủ đề: *Light*, *Dark*, *System*.
- Mặc định là *System*.
- Chủ đề được giữ sau khi đóng và mở lại app.

### SET-02. Ngôn ngữ và định dạng mặc định

**Là** người dùng Việt Nam, **tôi muốn** ứng dụng dùng tiếng Việt và định dạng quen thuộc ngay từ đầu, **để** không phải cấu hình gì thêm.

**Tiêu chí chấp nhận:**
- Ngôn ngữ mặc định là Tiếng Việt.
- Ngày hiển thị theo dd/MM/yyyy; giờ theo 24 giờ; tuần bắt đầu từ Thứ Hai.
- Múi giờ cố định Asia/Ho_Chi_Minh.

### SET-03. Đăng nhập và đăng xuất

**Là** người dùng, **tôi muốn** mở khóa và khóa ứng dụng bằng PIN cục bộ, **để** dữ liệu trên thiết bị này được bảo vệ.

**Tiêu chí chấp nhận:**
- Tạo PIN lần đầu và mở khóa bằng PIN từ 4 đến 12 chữ số; tài khoản Google chỉ để liên kết lấy dữ liệu (xem SYN-01).
- Có thể khóa ứng dụng; sau khi khóa, các bản ghi Activity *In Progress* vẫn được giữ nguyên.
- Khi chưa mở khóa thì không truy cập được dữ liệu lịch, Task và Activity.

---

## Đếm ngược (Countdown) (`CDN`)

### CDN-01. Đếm ngược

**Là** người dùng, **tôi muốn** xem thời gian đếm ngược theo thời gian thực của Task có hạn và Event sắp diễn ra, **để** nắm rõ độ gấp và không trễ hạn.

**Tiêu chí chấp nhận:**
- Task có hạn và Event có giờ bắt đầu hợp lệ được đếm ngược theo thời gian thực.
- Task chỉ có ngày hạn: đếm đến `00:00` ngày hôm sau; Task có giờ: đếm đến đúng giờ hạn.
- Event cả ngày: đếm đến `00:00` ngày diễn ra; Event có giờ: đếm đến đúng giờ bắt đầu.
- Task quá hạn hiển thị thời gian đã quá hạn; Event đã bắt đầu không hiển thị đếm ngược.
- Task không có hạn và Event không có giờ bắt đầu hợp lệ không hiển thị đếm ngược.

### CDN-02. Countdown ở Sidebar

**Là** người dùng, **tôi muốn** mở mục Countdown ngay từ Sidebar, **để** xem tập trung tất cả Task và Event đang đếm ngược.

**Tiêu chí chấp nhận:**
- Countdown là một mục chọn độc lập trong Sidebar.
- Hiển thị cả Task và Event đủ điều kiện; mỗi mục có tiêu đề, thời gian còn lại (hoặc đã quá hạn) và loại (`Task` hoặc `Event`).
- Chọn một mục sẽ mở chi tiết tương ứng; danh sách tự cập nhật theo thời gian thực.
- Task đã hoàn thành và Event đã bắt đầu không hiển thị trong danh sách.
- Countdown không thay thế Reminder.

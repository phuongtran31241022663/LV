# Yêu cầu chức năng (FR)

> **Cập nhật:** 24/12/2026 · **Liên quan:** [User Stories](User-Stories.md) · [Test Cases](../07-testing/Test-Cases.md) · [SRS](SRS.md)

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
<!-- /toc -->

Danh sách việc hệ thống phải làm, mỗi dòng kiểm thử được. Truy vết: Story → FR → [Test case](../07-testing/Test-Cases.md). Quy tắc nghiệp vụ `BR-xx` ở [SRS](SRS.md). Việc chưa làm xem [TODO.md](../01-project/TODO.md).

Mã `FR-<NHÓM>-<số>`. Ưu tiên (Must/Should/Could) là đề xuất, chưa được chủ dự án duyệt. Nhóm `UX` là yêu cầu giao diện chưa có story.

## Quản lý Calendar (`CAL`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-CAL-001 | Tạo Calendar với tên hiển thị (bắt buộc), mô tả, màu sắc (6 tông) và tài khoản Google liên kết. | CAL-01 | Must |
| FR-CAL-002 | Sửa thông tin Calendar; hệ thống ghi nhận thời điểm tạo và cập nhật. | CAL-01 | Must |
| FR-CAL-003 | Mỗi Event thuộc đúng một Calendar; một Calendar chứa nhiều Event. | CAL-01 | Must |
| FR-CAL-004 | Cho phép nhiều Calendar, mỗi Calendar gắn với một tài khoản Google (có thể khác nhau). | CAL-01 | Should |
| FR-CAL-005 | Bật/ẩn Calendar từ danh sách Calendar ở Sidebar. | CAL-02 | Must |
| FR-CAL-006 | Calendar bị ẩn: Event không hiển thị trên lưới lịch; không xóa Calendar hay Event; bật lại thì hiển thị đầy đủ như trước. | CAL-02 | Must |
| FR-CAL-007 | Xóa Calendar phải có hộp thoại xác nhận trước khi thực hiện. | CAL-03 | Must |
| FR-CAL-008 | Xóa Calendar đưa các Event bên trong vào Thùng rác theo quy tắc như xóa Event. | CAL-03 | Must |
| FR-CAL-009 | Xóa Calendar trong LichViet không xóa bất cứ thứ gì trên tài khoản Google. | CAL-03 | Must |

## Quản lý Event (`EVT`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-EVT-001 | Nhập được: tiêu đề (bắt buộc), mô tả, địa điểm, Calendar, bắt đầu, kết thúc, cả ngày, Bận/Rảnh, tài khoản Google liên quan và mốc nhắc. | EVT-01 | Must |
| FR-EVT-002 | Event không chọn Calendar thì vào Calendar "Chưa phân loại" của tài khoản mặc định. | EVT-01 | Must |
| FR-EVT-003 | Hệ thống tự ghi nhận thời gian tạo và cập nhật của Event. | EVT-01 | Must |
| FR-EVT-004 | Sửa và xóa được Event. | EVT-01 | Must |
| FR-EVT-005 | Hệ thống không cung cấp khách mời, Meet, tệp đính kèm, chia sẻ/phân quyền Calendar, thông báo web/email. | EVT-01 | Must |
| FR-EVT-006 | Event có giờ: nhập giờ bắt đầu/kết thúc; hiển thị đúng khung giờ trên lưới ngày/tuần. | EVT-02 | Must |
| FR-EVT-007 | Event có giờ có mốc nhắc mặc định 10 phút trước giờ bắt đầu. | EVT-02 | Must |
| FR-EVT-008 | Event cả ngày: chọn "Cả ngày" thì chỉ nhập ngày; hiển thị ở khu vực cả ngày trên lưới. | EVT-03 | Must |
| FR-EVT-009 | Event cả ngày có mốc nhắc mặc định 09:00 ngày hôm trước. | EVT-03 | Must |
| FR-EVT-010 | Event nhiều ngày hiển thị liên tục trên mọi ngày trong khoảng. | EVT-04 | Must |
| FR-EVT-011 | Event cả ngày: ngày kết thúc là ngày cuối, tính cả ngày đó; Event kết thúc "12/12" hiển thị đến hết 12/12 và ngày 12/12 tính vào thời lượng. | EVT-04 | Must |
| FR-EVT-012 | Lặp Event theo ngày, tuần, tháng hoặc năm. | EVT-05 | Should |
| FR-EVT-013 | Tùy chỉnh khoảng cách lặp, ngày trong tuần hoặc ngày trong tháng. | EVT-05 | Should |
| FR-EVT-014 | Kết thúc chuỗi lặp: không giới hạn, đến một ngày, hoặc sau số lần đã chọn. | EVT-05 | Should |
| FR-EVT-015 | Chọn "không giới hạn" vẫn tối đa 730 lần; giao diện hiển thị ngày kết thúc thực tế của chuỗi. | EVT-05 | Should |
| FR-EVT-016 | Chỉ sinh các lần xuất hiện trong khoảng thời gian đang xem, không tạo sẵn toàn bộ. | EVT-05 | Should |
| FR-EVT-017 | Khi sửa Event lặp, người dùng chọn một trong ba phạm vi: Chỉ lần này / Lần này và các lần sau / Toàn bộ chuỗi. | EVT-06 | Should |
| FR-EVT-018 | "Chỉ lần này": chỉ lần được chọn thay đổi (tạo ngoại lệ); các lần khác giữ nguyên. | EVT-06 | Should |
| FR-EVT-019 | "Lần này và các lần sau": các lần trước giữ nguyên; từ lần được chọn trở đi mang thông tin mới (tách chuỗi). | EVT-06 | Should |
| FR-EVT-020 | "Toàn bộ chuỗi": cập nhật quy tắc lặp và nội dung của cả chuỗi. | EVT-06 | Should |
| FR-EVT-021 | Khi xóa Event lặp, người dùng chọn phạm vi: Chỉ lần này (lần đó biến mất) / Lần này và các lần sau (cắt chuỗi) / Toàn bộ chuỗi (chuỗi và ngoại lệ vào Thùng rác). | EVT-07 | Should |

## Nhắc (Reminder) (`REM`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-REM-001 | LichViet chỉ lưu quy tắc nhắc (nhắc khi nào); không tự gửi thông báo cho Event. | REM-01 | Must |
| FR-REM-002 | Thông báo Event thực tế hiển thị trên app Google Calendar trên điện thoại nhờ đồng bộ hai chiều. | REM-01 | Must |
| FR-REM-003 | Nhắc Task hiển thị trong LichViet khi người dùng mở app. | REM-01 | Must |
| FR-REM-004 | Không có thông báo web hoặc email. | REM-01 | Must |
| FR-REM-005 | Event có giờ: mốc nhắc mặc định "10 phút trước" được điền sẵn; đổi được thời điểm, thêm mốc khác hoặc chọn "Không nhắc". | REM-02 | Must |
| FR-REM-006 | Đổi giá trị mặc định trong Cài đặt chỉ áp dụng cho Event tạo sau đó; Event cũ giữ nguyên. | REM-02 | Must |
| FR-REM-007 | Thời điểm nhắc = giờ bắt đầu − khoảng nhắc (Event 14:00, nhắc trước 30 phút → 13:30). | REM-02 | Must |
| FR-REM-008 | Event cả ngày có cấu hình nhắc riêng (mặc định 09:00 ngày hôm trước, theo Asia/Ho_Chi_Minh; Google Calendar không nhận mốc sau 00:00 ngày diễn ra); đổi hoặc "Không nhắc" được trên từng Event. | REM-03 | Must |
| FR-REM-009 | Thêm tối đa 5 mốc tùy chỉnh cho mỗi Event; mỗi mốc trong khoảng 0–40320 phút trước giờ bắt đầu; giá trị ngoài khoảng bị từ chối kèm thông báo rõ ràng. | REM-04 | Must |
| FR-REM-010 | Event lặp: mỗi lần xuất hiện có mốc nhắc theo chuỗi; ngoại lệ nhắc theo giờ thực tế; lần bị xóa/loại trừ không có nhắc; sửa chuỗi/ngoại lệ thì tính lại; không tạo sẵn vô hạn. | REM-05 | Should |
| FR-REM-011 | Task có hạn ngày+giờ nhắc đúng hạn; chỉ có ngày nhắc 09:00 ngày đến hạn (Asia/Ho_Chi_Minh); không có hạn thì không nhắc. | REM-06 | Must |
| FR-REM-012 | Hoàn thành Task: hủy các mốc nhắc chưa đến; bỏ hoàn thành: tính lại theo hạn hiện tại. | REM-06 | Must |
| FR-REM-013 | Nhắc theo giờ hạn của Task không hiển thị được trên app Google Calendar (Google chỉ lưu ngày hạn) — giới hạn đã chấp nhận. | REM-06 | Must |

## Hiển thị lịch (`DSP`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-DSP-001 | Chế độ Day: dòng thời gian theo giờ; Event có giờ đúng vị trí; Event cả ngày ở khu vực riêng; Event nhiều giờ đúng độ dài; Event trùng giờ đều hiển thị và chọn được. | DSP-01 | Must |
| FR-DSP-002 | Chế độ Week: 7 ngày từ ngày bắt đầu tuần (mặc định Thứ Hai); dòng thời gian theo giờ; hàng "Cả ngày" riêng; Event nhiều giờ và trùng giờ hiển thị đúng. | DSP-02 | Must |
| FR-DSP-003 | Chế độ Month: mỗi ô ngày hiển thị Event của ngày; Event nhiều ngày liên tục qua các ô; xem được tất cả Event của một ngày; chuyển tháng trước/sau. | DSP-03 | Must |
| FR-DSP-004 | Chế độ Year: 12 tháng trong một màn hình; đánh dấu ngày có Event; chọn ngày để chuyển sang chế độ chi tiết. | DSP-04 | Should |
| FR-DSP-005 | Chế độ Schedule: Event sắp theo thời gian, nhóm theo ngày; Event cả ngày/nhiều ngày đúng vị trí; chỉ tải Event trong khoảng đang xem. | DSP-05 | Should |
| FR-DSP-006 | Điều hướng: nút Today, trước/sau theo chế độ, chọn ngày bằng Date Picker và Mini Calendar, chuyển giữa 5 chế độ xem. | DSP-06 | Must |
| FR-DSP-007 | Ngày hiện tại được làm nổi bật trên lịch; ngày và tuần đang xem được làm nổi bật trên Mini Calendar. | DSP-06 | Must |
| FR-DSP-008 | Chế độ xem mặc định được lưu theo tài khoản và mở lại đúng ở lần sau. | DSP-06 | Must |
| FR-DSP-009 | Cài đặt: chế độ xem mặc định (5 chế độ), ngày bắt đầu tuần (mặc định Thứ Hai), bật/tắt hiển thị cuối tuần. | DSP-07 | Must |
| FR-DSP-010 | Định dạng giờ 12/24 (mặc định 24); ngày dd/MM/yyyy; múi giờ cố định Asia/Ho_Chi_Minh, không đổi được; không hiển thị nhãn thừa như "GMT+7". | DSP-08 | Must |
| FR-DSP-011 | Bật lớp Task: Task có hạn hiển thị trên lịch; tắt: không hiển thị trên lịch nhưng vẫn còn trong danh sách Task. | DSP-09 | Must |

## Quản lý Task (`TSK`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-TSK-001 | Tạo Task: chỉ tiêu đề bắt buộc; mô tả, màu, hạn hoàn thành, Task con là tùy chọn; mỗi Task có ID riêng. | TSK-01 | Must |
| FR-TSK-002 | Tự ghi nhận thời gian tạo, cập nhật và hoàn thành thực tế; sửa được mọi thông tin của Task. | TSK-01 | Must |
| FR-TSK-003 | Chọn hạn chỉ ngày hoặc ngày kèm giờ; giao diện phân biệt được hai loại hạn. | TSK-02 | Must |
| FR-TSK-004 | Task chỉ có ngày hạn: quá hạn từ ngày kế tiếp (hạn 10/12 → quá hạn từ 11/12). | TSK-02 | Must |
| FR-TSK-005 | Task có ngày và giờ: quá hạn khi bây giờ > hạn (đúng giây hạn chưa quá hạn). | TSK-02 | Must |
| FR-TSK-006 | Ba trạng thái Incomplete / Overdue / Completed; chưa xong & chưa quá hạn → Incomplete; chưa xong & quá hạn → Overdue. | TSK-03 | Must |
| FR-TSK-007 | Hoàn thành (từ Incomplete hoặc Overdue) → Completed và ghi thời gian hoàn thành thực tế; người dùng sửa được; về Incomplete thì xóa thời gian đó. | TSK-03 | Must |
| FR-TSK-008 | Khi đổi hạn, trạng thái được xác định lại theo thời điểm hiện tại (Overdue gia hạn sang tương lai → Incomplete). | TSK-03 | Must |
| FR-TSK-009 | Task con chỉ một cấp; Task cha có Task con hiển thị tiến độ = xong ÷ tổng × 100%; không có Task con thì không hiển thị tiến độ; trạng thái cha do người dùng quyết định. | TSK-04 | Must |
| FR-TSK-010 | Task cha hiển thị danh sách Task con, mở rộng/thu gọn; tạo, sửa, xóa, đổi trạng thái từng Task con; không có Task cháu. | TSK-06 | Must |
| FR-TSK-011 | Xóa Task cha có Task con: hộp thoại xác nhận; Yes → cha và toàn bộ con vào Thùng rác; No → hủy, không đổi gì. | TSK-05 | Must |
| FR-TSK-012 | Hai chế độ xem Task: Danh sách và Eisenhower Matrix; chuyển qua lại không đổi dữ liệu; chế độ xem được giữ lại. | TSK-07 | Should |
| FR-TSK-013 | Ma trận có 4 nhóm (Quan trọng/Không × Khẩn cấp/Không); "Quan trọng" và "Khẩn cấp" do người dùng tự đánh dấu trên từng Task. | TSK-07 | Should |

## Ghi nhận hoạt động (Activity) (`ACT`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-ACT-001 | Bản ghi hoạt động gồm: tên (bắt buộc), kiểu thời gian (Thời điểm/Khoảng thời gian), ngày, giờ bắt đầu (bắt buộc với Khoảng), ngày/giờ kết thúc, ghi chú; hệ thống tự gán ID, thời gian tạo/cập nhật. | ACT-01 | Should |
| FR-ACT-002 | Kiểu Thời điểm: nhập ngày, giờ tùy chọn (không nhập thì lưu trống); không có Duration và không có trạng thái. | ACT-02 | Should |
| FR-ACT-003 | Khoảng thời gian — "Bắt đầu trước": nhập tên, ngày, giờ bắt đầu → In Progress. | ACT-03 | Should |
| FR-ACT-004 | Khoảng thời gian — "Ghi đủ một lần": có bắt đầu và kết thúc → Completed; cho phép giờ kết thúc trong quá khứ. | ACT-03 | Should |
| FR-ACT-005 | Giờ kết thúc không được trước giờ bắt đầu; nhập sai thì báo lỗi và không lưu. | ACT-03, ACT-05 | Should |
| FR-ACT-006 | Duration tự tính = giờ kết thúc − giờ bắt đầu và tự cập nhật khi dữ liệu đổi. | ACT-03, ACT-05 | Should |
| FR-ACT-007 | Cho phép nhiều bản ghi In Progress cùng lúc; đóng app hoặc đăng xuất vẫn giữ In Progress. | ACT-04 | Should |
| FR-ACT-008 | Mở lại app: hỏi người dùng có tiếp tục ghi nhận không; chọn không tiếp tục → Cancelled. | ACT-04 | Should |
| FR-ACT-009 | Sửa mọi thông tin của bản ghi (kể cả Completed); chuyển giữa Thời điểm và Khoảng thời gian (yêu cầu nhập trường còn thiếu trước khi lưu). | ACT-05 | Should |
| FR-ACT-010 | Chỉ bản ghi In Progress mới hủy được → Cancelled; Cancelled không có Duration và không tính vào thống kê hoàn thành. | ACT-06 | Should |

## Thùng rác (dùng chung) (`TRS`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-TRS-001 | Xóa Event, Task hoặc Activity là xóa mềm: đưa vào Thùng rác. | EVT-07, TSK-05, ACT-07 | Must |
| FR-TRS-002 | Mục trong Thùng rác được giữ tối đa 90 ngày rồi tự xóa vĩnh viễn. | EVT-07, TSK-05, ACT-07 | Must |
| FR-TRS-003 | Khôi phục mục trong Thùng rác nguyên trạng (dữ liệu và trạng thái trước khi xóa). | EVT-07, TSK-05, ACT-07 | Must |
| FR-TRS-004 | Người dùng xóa vĩnh viễn thủ công được từ Thùng rác. | EVT-07, TSK-05, ACT-07 | Must |

## Đồng bộ Google (`SYN`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-SYN-001 | Liên kết một hoặc nhiều tài khoản Google; mỗi Calendar gắn đúng một tài khoản. | SYN-01 | Must |
| FR-SYN-002 | Sau khi liên kết, đồng bộ toàn bộ Calendar của tài khoản, lấy dữ liệu từ 30 ngày trước đến 365 ngày sau ngày liên kết. | SYN-01 | Must |
| FR-SYN-003 | Trong Cài đặt, chọn tài khoản mặc định cho Event mới. | SYN-01, SYN-06 | Must |
| FR-SYN-004 | Tạo, sửa, xóa Event trên LichViet được đẩy lên Google. | SYN-02 | Must |
| FR-SYN-005 | Thay đổi Event trên Google được kéo về LichViet. | SYN-02 | Must |
| FR-SYN-006 | Đồng bộ chạy định kỳ tự động và cho phép làm mới thủ công. | SYN-02 | Must |
| FR-SYN-007 | Khi lỗi/mất mạng: hệ thống thử lại; làm mới thủ công được; không có mạng thì hiển thị trang thông báo offline. | SYN-02 | Must |
| FR-SYN-008 | Tuân thủ giới hạn đồng bộ: ≤ 730 lần/chuỗi lặp; ≤ 5 mốc nhắc/Event, 0–40320 phút; không đồng bộ khách mời, Meet, tệp đính kèm; việc nhắc do Google Calendar thực hiện. | SYN-03 | Must |
| FR-SYN-009 | Cùng một Event/Task bị sửa ở hai phía: giữ bản có Updated At mới hơn (last-write-wins). | SYN-04 | Must |
| FR-SYN-010 | Task đồng bộ hai chiều với Google Tasks ở mức ngày hạn; giờ hạn là thông tin riêng của LichViet, không đẩy sang Google. | SYN-05 | Must |
| FR-SYN-011 | Ánh xạ trạng thái: Incomplete → "chưa làm"; Overdue và Completed → "đã làm" bên Google. | SYN-05 | Must |
| FR-SYN-012 | Mỗi tài khoản liên kết có Calendar mặc định "Chưa phân loại"; Event mới vào đó trừ khi chọn Calendar khác. | SYN-06 | Must |
| FR-SYN-013 | Ngắt liên kết tài khoản: hộp thoại xác nhận; xác nhận thì xóa Calendar và Event của tài khoản khỏi LichViet, không xóa trên Google; hủy thì không đổi; nếu là tài khoản mặc định thì chuyển mặc định sang tài khoản còn lại. | SYN-07 | Must |

## Cài đặt chung & đăng nhập (`SET`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-SET-001 | Chọn chủ đề Light / Dark / System (mặc định System); giữ sau khi đóng và mở lại app. | SET-01 | Must |
| FR-SET-002 | Mặc định: Tiếng Việt, dd/MM/yyyy, 24 giờ, tuần bắt đầu Thứ Hai, múi giờ Asia/Ho_Chi_Minh. | SET-02 | Must |
| FR-SET-003 | Mở khóa bằng PIN cục bộ (cấp mã phiên cục bộ ngẫu nhiên hạn 7 ngày trong `localStorage`, không lưu PIN/token Google) và xóa phiên khi người dùng chọn khóa/đăng xuất; tài khoản Google chỉ dùng để liên kết dữ liệu. | SET-03 | Must |
| FR-SET-004 | Sau khi đăng xuất, các bản ghi Activity In Progress vẫn được giữ nguyên. | SET-03 | Must |
| FR-SET-005 | Khi chưa mở khóa bằng PIN thì không truy cập được dữ liệu lịch, Task và Activity. | SET-03 | Must |

## Đếm ngược (Countdown) (`CDN`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-CDN-001 | Task có hạn và Event có giờ bắt đầu hợp lệ được đếm ngược theo thời gian thực. | CDN-01 | Should |
| FR-CDN-002 | Mốc đích: Task chỉ ngày → 00:00 ngày hôm sau; Task có giờ → đúng giờ hạn; Event cả ngày → 00:00 ngày diễn ra; Event có giờ → đúng giờ bắt đầu. | CDN-01 | Should |
| FR-CDN-003 | Task quá hạn hiển thị thời gian đã quá hạn; Event đã bắt đầu, Task không hạn và Event không có giờ hợp lệ thì không hiển thị đếm ngược. | CDN-01 | Should |
| FR-CDN-004 | Mục "Đếm ngược" độc lập ở Sidebar liệt kê Task và Event đủ điều kiện (tiêu đề, thời gian còn lại/đã quá hạn, loại); chọn một mục mở chi tiết; danh sách tự cập nhật theo thời gian thực. | CDN-02 | Should |
| FR-CDN-005 | Task đã hoàn thành và Event đã bắt đầu không có trong danh sách; Countdown không thay thế Reminder. | CDN-02 | Should |

## Yêu cầu giao diện bổ sung từ review (`UX`)

| Mã | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-UX-001 | Bỏ nút tạo mới dạng FAB nổi; chuyển nút "Tạo sự kiện" vào toolbar Lịch (`CalendarToolbar`), giữ nguyên nút tạo trong Công việc/Hoạt động. | — | Should |
| FR-UX-002 | Đã bỏ phím tắt toàn cục (`N`, `/`, `Ctrl/Cmd+K`) và nhãn phím tắt trên giao diện theo quyết định ngày 25/12/2026; vẫn giữ `Esc`/`Tab` cho hộp thoại và popover truy cập (a11y). Ngày 27/12/2026 chủ dự án thêm phím mũi tên trong mục Lịch: `←`/`→` đổi 1 ngày, `↑`/`↓` đổi 1 tuần. | — | Should |
| FR-UX-003 | Top header có chip đếm ngược mục sắp tới sớm nhất (Event + Task) dạng "2 ngày 03:12:45", cập nhật mỗi giây; bấm chip mở chi tiết mục; mục sớm nhất (chưa quá hạn) được làm nổi bật trong mục Đếm ngược. | — | Should |
| FR-UX-004 | Biểu tượng chuông mở popover liệt kê mục quá hạn/sắp tới; bấm để mở mục. | — | Should |
| FR-UX-005 | Ô tìm kiếm chung lọc Event, Task và Activity theo tiêu đề hoặc ghi chú, giữ kết quả phù hợp với mục đang xem. | — | Should |
| FR-UX-005 | Chỉ báo mạng: biểu tượng wifi; mất mạng thật hoặc bấm giả lập thì đổi đỏ "Mất mạng". | — | Could |
| FR-UX-006 | Thứ tự biểu tượng bên phải top header (trái → phải): mất mạng, chủ đề, thông báo, thùng rác, cài đặt (đã bỏ nút hồ sơ ngày 25/12/2026; nút Đăng xuất chuyển vào Cài đặt). | — | Could |
| FR-UX-007 | Desktop (`lg+`) có Sidebar trái thu gọn được (nút menu, trượt 250 ms, đẩy nội dung và nhớ trạng thái; mục đang chọn tô nền pastel + chữ đậm; badge đếm màu riêng). Mobile/tablet (`< lg`) bỏ Sidebar và nút menu; dưới cùng là Floating Search Bar full ngang, ngay phía trên sát mép phải là nút điều hướng nổi gọn (không dấu chevron, trượt dọc chuyển mục ngay lập tức, dùng chung `PRIMARY_NAV` với Sidebar); bật/ẩn lịch cũng có trong Cài đặt → Lịch của tôi. | — | Should |
| FR-UX-008 | Dưới tiêu đề lịch hiển thị "Tuần N" (ISO); chế độ Ngày hiển thị "Thứ sáu, 11/12/2026". | — | Could |
| FR-UX-009 | Kéo-thả Event trên lịch để đổi thời gian; có snackbar hoàn tác. | — | Should |
| FR-UX-010 | Màn Cài đặt: sidebar nhóm cài đặt bên trái, nội dung bên phải. | — | Should |
| FR-UX-011 | Ẩn thanh cuộn ở thành phần con nhưng vẫn cuộn được bằng chuột/phím/cảm ứng; header 2 hàng ở màn hẹp. | — | Could |
| FR-UX-012 | Không hiển thị nhãn thông tin thừa (ví dụ "GMT+7"); nút "Lớp Task" trong toolbar lịch. | — | Could |

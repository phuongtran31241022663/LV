# Đặc tả yêu cầu phần mềm (SRS)

> **Cập nhật:** 24/12/2026 · **Liên quan:** [PRD](../01-project/PRD.md) · [FR](FR.md) · [NFR](NFR.md)

**Mục lục**
<!-- toc -->
- [1. Mục đích và phạm vi](#1-mục-đích-và-phạm-vi)
- [2. Thuật ngữ](#2-thuật-ngữ)
- [3. Chức năng chính](#3-chức-năng-chính)
- [4. Người dùng và môi trường](#4-người-dùng-và-môi-trường)
- [5. Ràng buộc từ Google](#5-ràng-buộc-từ-google)
- [6. Quy tắc nghiệp vụ](#6-quy-tắc-nghiệp-vụ)
- [7. Đăng nhập](#7-đăng-nhập)
- [Phụ lục A. Truy vết theo nhóm](#phụ-lục-a-truy-vết-theo-nhóm)
<!-- /toc -->

Tổng hợp **hệ thống phải làm gì** và các **quy tắc nghiệp vụ**. Chi tiết nằm ở [User-Stories](User-Stories.md) → [FR](FR.md) → [Test-Cases](../07-testing/Test-Cases.md); phi chức năng ở [NFR](NFR.md). Việc chưa làm và câu hỏi còn mở: [TODO.md](../01-project/TODO.md).

## 1. Mục đích và phạm vi

LichViet là ứng dụng quản lý thời gian cá nhân, một người dùng, gồm: **Calendar/Event**, **Task**, **Activity**, **Countdown**, Thùng rác và đồng bộ hai chiều với Google Calendar/Tasks. Xem [PRD](../01-project/PRD.md).

Ngoài phạm vi: khách mời và phản hồi lời mời, Google Meet, tệp đính kèm, chia sẻ lịch, thông báo web/email, nhiều người dùng, đổi múi giờ.

## 2. Thuật ngữ

| Từ | Nghĩa |
|---|---|
| Calendar | Nhóm các Event, có tên và màu |
| Event | Sự kiện: có giờ, cả ngày, nhiều ngày hoặc lặp |
| Task | Việc cần làm, có hạn; có thể có Task con (một cấp) |
| Activity | Nhật ký việc đã/đang làm: *Thời điểm* hoặc *Khoảng thời gian* |
| Countdown | Đồng hồ đếm ngược tới hạn Task hoặc giờ bắt đầu Event |
| Thùng rác | Nơi giữ bản ghi đã xóa 90 ngày |
| Overdue (Quá hạn) | Trạng thái của Task, tính từ hạn, không lưu |

## 3. Chức năng chính

| Nhóm | Nội dung | Story |
|---|---|---|
| Calendar | Nhiều Calendar, màu, bật/ẩn, xóa | CAL-01…03 |
| Event | Có giờ, cả ngày, nhiều ngày, lặp, sửa/xóa theo phạm vi, Thùng rác | EVT-01…07 |
| Nhắc | Quy tắc nhắc (tối đa 5 mốc); thông báo thực tế do Google Calendar | REM-01…06 |
| Hiển thị | Ngày, Tuần, Tháng, Năm, Lịch trình; điều hướng; lớp Task | DSP-01…09 |
| Task | Hạn ngày/giờ, trạng thái, Task con, ma trận Eisenhower | TSK-01…07 |
| Activity | Thời điểm / Khoảng thời gian, Đang ghi, hủy | ACT-01…07 |
| Đồng bộ Google | Liên kết, hai chiều, xung đột, tài khoản mặc định, ngắt liên kết | SYN-01…07 |
| Cài đặt | Chủ đề, mặc định khu vực, PIN khóa/mở ứng dụng | SET-01…03 |
| Đếm ngược | Danh sách và chip trên header | CDN-01…02 |

## 4. Người dùng và môi trường

- Một người dùng (chủ hệ thống), dùng trình duyệt trên máy tính; điện thoại nhận nhắc qua app Google Calendar.
- Web: React + Vite + TypeScript; dữ liệu chính lưu IndexedDB qua Repository. Host tĩnh dự kiến GitHub Pages; không có backend riêng. Xem [Techstack](../04-architecture/Techstack.md).

## 5. Ràng buộc từ Google

Một chuỗi lặp tối đa 730 lần · tối đa 5 mốc nhắc mỗi Event, mỗi mốc 0–40320 phút · Task chỉ có hạn mức ngày.

## 6. Quy tắc nghiệp vụ

| Mã | Quy tắc |
|---|---|
| BR-01 | Múi giờ nghiệp vụ cố định Asia/Ho_Chi_Minh (UTC+07:00); không cho đổi; không hiển thị nhãn "GMT+7". |
| BR-02 | Mặc định khu vực Việt Nam: tiếng Việt; ngày dd/MM/yyyy; giờ 24 giờ; tuần bắt đầu Thứ Hai. |
| BR-03 | Một Event thuộc đúng một Calendar; một Calendar chứa nhiều Event; mỗi Calendar gắn với tối đa một tài khoản Google (các Calendar có thể gắn tài khoản khác nhau). |
| BR-04 | Bật/ẩn Calendar chỉ đổi hiển thị; không xóa Calendar hay Event. |
| BR-05 | Xóa Event/Task/Activity là xóa mềm vào Thùng rác; giữ tối đa 90 ngày rồi tự xóa vĩnh viễn; khôi phục nguyên trạng; xóa vĩnh viễn thủ công được. |
| BR-06 | Event cả ngày: ngày kết thúc là NGÀY CUỐI, tính cả ngày đó (inclusive) — Event kết thúc "12/12" hiển thị đến hết 12/12 (đúng như cột ngay_ket_thuc trong schema). Khi đồng bộ Google: gửi end.date = ngày cuối + 1, nhận về thì trừ 1. Chốt 14/12/2026. |
| BR-07 | Chuỗi lặp theo RFC 5545 (RRULE/RDATE/EXDATE); tối đa 730 lần/chuỗi (kể cả "không giới hạn"), bằng giới hạn của Google Calendar; chỉ sinh các lần trong khoảng xem, không tạo sẵn toàn bộ. |
| BR-08 | Sửa/xóa Event lặp có ba phạm vi: chỉ lần này / lần này và các lần sau / toàn bộ chuỗi. |
| BR-09 | Nhắc Event: tối đa 5 mốc tùy chỉnh, mỗi mốc 0–40320 phút trước giờ bắt đầu; mặc định 10 phút (Event có giờ) và 09:00 ngày hôm trước (Event cả ngày); đổi mặc định chỉ áp dụng cho Event tạo sau. |
| BR-10 | LichViet chỉ lưu quy tắc nhắc, không tự gửi thông báo Event; nhắc thực tế do app Google Calendar trên điện thoại; nhắc Task chỉ hiển thị trong LichViet khi mở app; không có thông báo web/email. |
| BR-11 | Hạn Task: chỉ ngày → quá hạn từ ngày kế tiếp (00:00); có ngày và giờ → quá hạn khi bây giờ > hạn (đúng giây hạn chưa quá hạn). Chốt 14/12/2026, theo view v_tasks. |
| BR-12 | Trạng thái Task: Incomplete / Overdue / Completed (Overdue là trạng thái tính từ hạn). Hoàn thành ghi thời gian hoàn thành thực tế (sửa tay được); về Incomplete thì xóa; đổi hạn thì xác định lại trạng thái. |
| BR-13 | Task con chỉ một cấp; tiến độ Task cha = số Task con xong ÷ tổng Task con × 100%; trạng thái Task cha do người dùng quyết định, không tự đổi theo Task con. |
| BR-14 | Xóa Task cha có Task con: bắt buộc xác nhận; đồng ý thì Task cha và toàn bộ Task con vào Thùng rác. |
| BR-15 | Activity: kiểu Thời điểm (không trạng thái, không Duration) và kiểu Khoảng thời gian (In Progress/Completed/Cancelled); Completed suy ra từ dữ liệu giờ bắt đầu+kết thúc; kết thúc ≥ bắt đầu; Duration tự tính; chỉ hủy được bản ghi In Progress; cho phép nhiều In Progress; Cancelled không tính vào thống kê hoàn thành. |
| BR-16 | Đồng bộ Event hai chiều với Google Calendar; xung đột giải quyết theo last-write-wins dựa trên Updated At (áp dụng cho cả Event và Task); lệch đồng hồ có thể chọn nhầm bản. |
| BR-17 | Task đồng bộ với Google Tasks ở mức ngày hạn; giờ hạn là thông tin riêng của LichViet và không đẩy sang Google. Incomplete ánh xạ thành needsAction; Overdue và Completed ánh xạ thành completed. Khi Google không gửi giờ hạn, giữ giờ hạn cục bộ. Chốt 18/12/2026. |
| BR-18 | Liên kết tài khoản lần đầu: đồng bộ toàn bộ Calendar của tài khoản, lấy dữ liệu từ 30 ngày trước đến 365 ngày sau ngày liên kết. |
| BR-19 | Mỗi tài khoản Google liên kết có một Calendar mặc định tên "Chưa phân loại"; Event mới vào Calendar này của tài khoản mặc định (chọn trong Cài đặt) trừ khi người dùng chọn Calendar khác. |
| BR-20 | Ngắt liên kết tài khoản Google: có hộp thoại xác nhận; xóa Calendar, Event và Task đã liên kết với tài khoản khỏi LichViet; không xóa gì trên Google; nếu là tài khoản mặc định thì chuyển mặc định sang tài khoản còn lại. Task không liên kết vẫn giữ. Chốt 18/12/2026. |
| BR-21 | Đếm ngược: Task chỉ ngày → 00:00 ngày hôm sau; Task có giờ → đúng giờ hạn; Event cả ngày → 00:00 ngày diễn ra; Event có giờ → đúng giờ bắt đầu; Task quá hạn hiển thị thời gian đã quá hạn; Event đã bắt đầu, Task đã xong không hiển thị; Countdown không thay thế Reminder. |
| BR-22 | Ma trận Eisenhower: hai thuộc tính "Quan trọng" và "Khẩn cấp" do người dùng tự đánh dấu trên từng Task (không tự suy ra từ hạn). |
| BR-23 | Ngoài phạm vi: khách mời và phản hồi lời mời, Google Meet, tệp đính kèm, chia sẻ/phân quyền Calendar, thông báo web/email. |
| BR-24 | PIN cục bộ khóa giao diện và ngăn truy cập thông thường trên thiết bị; không phải tài khoản hay lớp bảo mật phía máy chủ. Sau khi mở khóa, thiết bị cấp mã phiên cục bộ ngẫu nhiên hạn 7 ngày (không lưu PIN gốc/hash/token Google) và xóa khi người dùng chọn Đăng xuất/Khóa. Tài khoản Google chỉ dùng để liên kết đồng bộ, không dùng đăng nhập LichViet. Cập nhật 25/12/2026. |

## 7. Đăng nhập

PIN cục bộ bảo vệ giao diện trên trình duyệt; không có phiên PHP hoặc tài khoản LichViet phía máy chủ. Liên kết Google là luồng riêng chỉ để đồng bộ dữ liệu.

## Phụ lục A. Truy vết theo nhóm

Mỗi nhóm có cùng mã ở ba tài liệu: story → yêu cầu → test case. `—` nghĩa là nhóm không có phần tương ứng.

| Nhóm | Tên | User Stories | FR | Test Cases |
|---|---|---|---|---|
| `CAL` | Quản lý Calendar | [xem](User-Stories.md#quản-lý-calendar-cal) | [xem](FR.md#quản-lý-calendar-cal) | [xem](../07-testing/Test-Cases.md#quản-lý-calendar-cal) |
| `EVT` | Quản lý Event | [xem](User-Stories.md#quản-lý-event-evt) | [xem](FR.md#quản-lý-event-evt) | [xem](../07-testing/Test-Cases.md#quản-lý-event-evt) |
| `REM` | Nhắc (Reminder) | [xem](User-Stories.md#nhắc-reminder-rem) | [xem](FR.md#nhắc-reminder-rem) | [xem](../07-testing/Test-Cases.md#nhắc-reminder-rem) |
| `DSP` | Hiển thị lịch | [xem](User-Stories.md#hiển-thị-lịch-dsp) | [xem](FR.md#hiển-thị-lịch-dsp) | [xem](../07-testing/Test-Cases.md#hiển-thị-lịch-dsp) |
| `TSK` | Quản lý Task | [xem](User-Stories.md#quản-lý-task-tsk) | [xem](FR.md#quản-lý-task-tsk) | [xem](../07-testing/Test-Cases.md#quản-lý-task-tsk) |
| `ACT` | Ghi nhận hoạt động (Activity) | [xem](User-Stories.md#ghi-nhận-hoạt-động-activity-act) | [xem](FR.md#ghi-nhận-hoạt-động-activity-act) | [xem](../07-testing/Test-Cases.md#ghi-nhận-hoạt-động-activity-act) |
| `TRS` | Thùng rác (dùng chung) | — | [xem](FR.md#thùng-rác-dùng-chung-trs) | [xem](../07-testing/Test-Cases.md#thùng-rác-dùng-chung-trs) |
| `SYN` | Đồng bộ Google | [xem](User-Stories.md#đồng-bộ-google-syn) | [xem](FR.md#đồng-bộ-google-syn) | [xem](../07-testing/Test-Cases.md#đồng-bộ-google-syn) |
| `SET` | Cài đặt chung & đăng nhập | [xem](User-Stories.md#cài-đặt-chung--đăng-nhập-set) | [xem](FR.md#cài-đặt-chung--đăng-nhập-set) | [xem](../07-testing/Test-Cases.md#cài-đặt-chung--đăng-nhập-set) |
| `CDN` | Đếm ngược (Countdown) | [xem](User-Stories.md#đếm-ngược-countdown-cdn) | [xem](FR.md#đếm-ngược-countdown-cdn) | [xem](../07-testing/Test-Cases.md#đếm-ngược-countdown-cdn) |
| `UX` | Yêu cầu giao diện bổ sung từ review | — | [xem](FR.md#yêu-cầu-giao-diện-bổ-sung-từ-review-ux) | [xem](../07-testing/Test-Cases.md#yêu-cầu-giao-diện-bổ-sung-từ-review-ux) |
| `NFR` | Phi chức năng | — | [NFR](NFR.md) | [xem](../07-testing/Test-Cases.md#phi-chức-năng-nfr) |

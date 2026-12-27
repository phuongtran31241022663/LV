# Trải nghiệm người dùng

> **Cập nhật:** 26/12/2026 · **Liên quan:** [DESIGN](DESIGN.md) · [User Stories](../02-requirements/User-Stories.md)

Cách người dùng thao tác với LichViet. Màu, chữ, khoảng cách nằm ở [DESIGN.md](DESIGN.md). Việc chưa làm xem [TODO.md](../01-project/TODO.md).

## 1. Nguyên tắc

1. **Giống Google Calendar** ở bố cục lịch, kéo-thả, màu theo Calendar.
2. **Không nhãn thừa:** không hiện "GMT+7", không lặp điều hiển nhiên.
3. **Một điểm nhấn mỗi vùng:** ngày hôm nay, mục đếm ngược sớm nhất, mục đang chọn ở Sidebar.
4. **Nhanh bằng bàn phím:** `N` tạo mới, `/` hoặc `Ctrl/⌘+K` tìm kiếm, `Esc` đóng.
5. **Dễ hoàn tác:** xóa mềm 90 ngày; kéo-thả có snackbar "Hoàn tác"; hỏi xác nhận khi xóa Task cha, Calendar, ngắt liên kết.
6. **Ba chủ đề:** Sáng / Tối / Theo hệ thống (mặc định).

## 2. Bố cục

```
┌──────────────────────── Top header ────────────────────────┐
│ ☰  [Tìm kiếm]      [chip đếm ngược]     📶 🌓 🔔 🗑 👤 ⚙    │
├───────────┬────────────────────────────────────────────────┤
│ Sidebar   │  Vùng làm việc                                 │
│  Lịch     │   Lịch: thanh điều khiển → lưới → chi tiết     │
│  Công việc│   Công việc: danh sách | ma trận + chi tiết    │
│  Đếm ngược│   Đếm ngược · Hoạt động: danh sách             │
│  Hoạt động│   Thùng rác · Cài đặt: màn riêng               │
│  Mini lịch│                                       ( FAB + )│
└───────────┴────────────────────────────────────────────────┘
```

- **Sidebar** có 4 mục, mỗi mục một màu: Lịch (xanh dương), Công việc (xanh lá), Đếm ngược (hổ phách), Hoạt động (hồng). Mục Lịch có Mini Calendar và danh sách Calendar (bật/ẩn, thêm).
- **Top header** (trái → phải): menu, tìm kiếm, chip đếm ngược, mất mạng, chủ đề, thông báo, thùng rác, hồ sơ, cài đặt (ngoài cùng bên phải).
- **Toolbar lịch:** Today, trước/sau, 5 chế độ (Ngày, Tuần, Tháng, Năm, Lịch trình), nút **Lớp Task**.
- **FAB** góc dưới phải; mờ 0,3 khi rê chuột nhưng vẫn bấm được.
- **Sidebar trên màn hẹp** là drawer: đóng bằng X, `Esc` hoặc bấm lớp phủ. Màn rộng: Sidebar đẩy nội dung và nhớ trạng thái mở/đóng.
- **Cài đặt:** nhóm cài đặt ở trái, nội dung ở phải.

**Lịch trên màn hình hẹp (`< lg`, chốt 26/12/2026).** Trên cùng là segment 5 chế độ, rồi tiêu đề kỳ, chuông, menu ⋮ (mục sắp tới, chi tiết ngày, chủ đề, thùng rác, cài đặt). Lịch phẳng, cuộn cả trang. Vuốt ngang chuyển kỳ. Nút ＋ tạo sự kiện; nút số ngày hiện khi kỳ đang xem không có hôm nay. Tìm kiếm và nút đổi mục ở đáy giữ nguyên.

## 3. Luồng chính

**Xem lịch.** Mở app vào chế độ mặc định (Tuần). Tháng: bấm số ngày để sang chế độ Ngày. Tuần: hàng "Cả ngày" riêng, Event trùng giờ chia làn. Lịch trình: nhóm theo ngày, 2 cột.

**Tạo/sửa Event.** `N`, FAB hoặc nhấp đúp ô ngày → nhập tiêu đề (bắt buộc), thời gian hoặc Cả ngày, Calendar, nhắc (mặc định 10 phút; Cả ngày 09:00). Kéo-thả để đổi giờ. Với Event lặp, khi sửa/xóa hỏi phạm vi: *Chỉ lần này / Lần này và các lần sau / Toàn bộ chuỗi*.

**Task.** Mục Công việc: Danh sách hoặc Ma trận Eisenhower (nhớ lựa chọn), chuyển chế độ bằng segment control; lọc trạng thái bằng dropdown. Thống kê việc đang mở và quá hạn nằm đối diện tiêu đề. Hạn "chỉ ngày" hoặc "ngày + giờ"; trạng thái Chưa xong / Quá hạn / Hoàn thành tự xác định. Task cha hiện tiến độ Task con (một cấp).

**Đếm ngược.** Chip trên header hiện mục sớm nhất dạng `2 ngày 03:12:45`, cập nhật mỗi giây. Mục Đếm ngược liệt kê tất cả, mục sớm nhất được tô nổi; Task quá hạn hiện thời gian đã quá hạn.

**Thông báo.** Chuông liệt kê mục quá hạn/sắp tới. LichViet không tự gửi thông báo Event; việc đó do Google Calendar trên điện thoại.

**Hoạt động.** Bản ghi *Thời điểm* (ngày, giờ tùy chọn) hoặc *Khoảng thời gian* (chỉ có giờ bắt đầu → Đang ghi; đủ giờ kết thúc → Hoàn thành). Hủy bản ghi Đang ghi → Đã hủy.

**Xóa và khôi phục.** Xóa Event, Task, Activity, Calendar → Thùng rác (90 ngày) → Khôi phục nguyên trạng hoặc Xóa vĩnh viễn.

**Mất mạng.** Biểu tượng wifi chuyển đỏ "Mất mạng".

## 4. Tương tác

| Thao tác | Kết quả |
|---|---|
| `N` | Lịch → tạo Event · Công việc → tạo Task · Hoạt động → focus ô tên |
| `/`, `Ctrl/⌘+K` | Focus ô tìm kiếm |
| `Esc` | Đóng drawer, hộp thoại, popover |
| Nhấp đúp ô ngày | Tạo tại ô đó |
| Kéo-thả Event | Đổi thời gian, có Hoàn tác |

Trạng thái chuẩn: mặc định, hover, vô hiệu, focus (viền 2 px). Tôn trọng `prefers-reduced-motion`.

## 5. Màn hình nhỏ

Rộng tối thiểu 320 px. Dưới 640 px: header 2 hàng, ẩn nút chủ đề và wifi để chip đếm ngược đủ chỗ (chủ đề vẫn đổi được trong Cài đặt), Sidebar là drawer. Cột tuần giãn đều để lấp chiều ngang. Thanh cuộn của thành phần con bị ẩn.

## 6. Văn phong

- Toàn bộ tiếng Việt. Thuật ngữ cố định: **Đếm ngược**, **Lớp Task**, **Cả ngày**, **Lịch trình**, **Công việc**, **Hoạt động**, **Thùng rác**.
- Ngày `dd/MM/yyyy`; tiêu đề "Tháng 12, 2026"; chế độ Ngày "Thứ sáu, 11/12/2026"; "Tuần N" theo ISO 8601. Giờ 24 giờ.

## 7. Quyết định thiết kế đang áp dụng

- FAB bo 16 px (khác chuẩn 8 px) vì là nút nổi 56 px.
- Header dưới 640 px ẩn nút chủ đề và wifi.
- Danh sách thành phần giao diện mong muốn của chủ dự án nằm ở `_archive/my/my_ui_notes.txt`.

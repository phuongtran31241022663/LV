# Yêu cầu phi chức năng (NFR)

> **Cập nhật:** 18/12/2026 · **Liên quan:** [SRS](SRS.md) · [Test Cases](../07-testing/Test-Cases.md)

**Mục lục**
<!-- toc -->
- [Bản địa hóa & định dạng (`LOC`)](#bản-địa-hóa--định-dạng-loc)
- [Nền tảng & tương thích (`PLT`)](#nền-tảng--tương-thích-plt)
- [Trải nghiệm & giao diện (`UX`)](#trải-nghiệm--giao-diện-ux)
- [Khả năng truy cập (`A11Y`)](#khả-năng-truy-cập-a11y)
- [Hiệu năng (`PERF`)](#hiệu-năng-perf)
- [Bảo mật (`SEC`)](#bảo-mật-sec)
- [Dữ liệu & lưu trữ (`DATA`)](#dữ-liệu--lưu-trữ-data)
- [Đồng bộ & độ tin cậy (`SYNC`)](#đồng-bộ--độ-tin-cậy-sync)
- [Bảo trì & chất lượng mã (`MNT`)](#bảo-trì--chất-lượng-mã-mnt)
- [Hạ tầng (`HOST`)](#hạ-tầng-host)
- [Tài liệu tham khảo](#tài-liệu-tham-khảo)
<!-- /toc -->

Ràng buộc về chất lượng: hiệu năng, bảo mật, truy cập, hạ tầng… Các con số là **đề xuất**, chưa được chủ dự án duyệt, trừ những dòng bắt nguồn từ quyết định của chủ dự án (ví dụ múi giờ, ngôn ngữ).

## Bản địa hóa & định dạng (`LOC`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-LOC-001 | Múi giờ nghiệp vụ cố định Asia/Ho_Chi_Minh (UTC+07:00); không cho đổi; không hiển thị nhãn "GMT+7". | Mọi thời điểm nghiệp vụ (hạn Task, đếm ngược, nhắc) tính theo UTC+7 bất kể múi giờ máy khách. |
| NFR-LOC-002 | Ngôn ngữ giao diện mặc định tiếng Việt; thuật ngữ Việt hóa (ví dụ "Đếm ngược"). | 100% chuỗi hiển thị cho người dùng là tiếng Việt, trừ tên riêng/định danh kỹ thuật trong trạng thái (Incomplete, In Progress…) nếu giữ nguyên. |
| NFR-LOC-003 | Định dạng mặc định: ngày dd/MM/yyyy; giờ 24 giờ; tuần bắt đầu Thứ Hai. | Có thể đổi giờ 12/24 và ngày bắt đầu tuần trong Cài đặt. |

## Nền tảng & tương thích (`PLT`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-PLT-001 | Nền tảng: Web trước, Android sau. | Logic miền và Repository không phụ thuộc React; nền tảng khác có thể thay adapter giao diện. |
| NFR-PLT-002 | Giao diện đáp ứng (responsive) từ rộng tối thiểu 320 px đến màn hình lớn. | Không vỡ bố cục ở 320 px, 640 px, 1024 px, 1440 px. |
| NFR-PLT-003 | Trình duyệt hỗ trợ: phiên bản hiện hành của Chrome, Edge, Firefox, Safari. | Chạy bộ kiểm thử giao diện trên 4 trình duyệt. |

## Trải nghiệm & giao diện (`UX`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-UX-001 | Nhịp chuyển động 250 ms; bo góc chuẩn 8 px; lưới 8 pt. | Mọi transition dùng 250 ms; bo góc 8 px (trừ chấm/badge tròn và FAB 16 px). |
| NFR-UX-002 | Hỗ trợ ba chủ đề Light / Dark / System, đổi tức thời không tải lại trang. | Đổi chủ đề cập nhật toàn bộ màu qua biến CSS. |
| NFR-UX-003 | Tôn trọng prefers-reduced-motion. | Khi bật giảm chuyển động, mọi animation/transition ≤ 0,01 ms. |
| NFR-UX-004 | Không có thanh cuộn hiển thị ở thành phần con nhưng vẫn cuộn được. | Cuộn được bằng chuột, bàn phím, cảm ứng. |

## Khả năng truy cập (`A11Y`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-A11Y-001 | Vòng focus nhìn thấy được cho mọi phần tử tương tác. | Dùng :focus-visible với outline 2 px màu hành động. |
| NFR-A11Y-002 | Độ tương phản chữ/nền đạt WCAG 2.1 AA (≥ 4,5:1 chữ thường). | Tính theo cặp màu trong DESIGN.md (xem DESIGN.md §Tương phản). |
| NFR-A11Y-003 | Có thể thao tác chính bằng bàn phím (tạo, tìm kiếm, đóng hộp thoại). | N, /, Ctrl+K, Esc hoạt động; hộp thoại bẫy focus. |

## Hiệu năng (`PERF`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-PERF-001 | Chuyển chế độ xem lịch mượt với lượng Event thực tế của một người dùng. | ≤ 200 ms với ≤ 500 Event trong khoảng xem (laptop tầm trung, Chrome). |
| NFR-PERF-002 | Tải lần đầu bản production nhanh. | LCP ≤ 2,5 s trên mạng 4G nhanh, cache lạnh. |
| NFR-PERF-003 | Đồng hồ đếm ngược cập nhật mỗi giây không gây giật hay tốn CPU đáng kể. | Một bộ định thời dùng chung (useNow); CPU nhàn rỗi < 5 %. |
| NFR-PERF-004 | Truy vấn Event theo khoảng xem từ Repository phản hồi nhanh. | p95 ≤ 500 ms với ≤ 5 000 Event (kể cả khai triển chuỗi lặp). |

## Bảo mật (`SEC`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-SEC-001 | Dữ liệu nghiệp vụ chỉ đọc qua Repository; UI không truy cập IndexedDB trực tiếp. | Rà soát import và kiểm thử luồng UI. |
| NFR-SEC-002 | PIN chỉ lưu salt và hash PBKDF2 trong IndexedDB; không ghi PIN dạng rõ vào mã, log hoặc dữ liệu xuất. | Rà soát mã và kiểm thử dữ liệu lưu. |
| NFR-SEC-003 | G12 dùng Google Identity Services Token model cho app tĩnh; không commit client secret; access token chỉ giữ trong bộ nhớ phiên. | Rà soát mã, `.env` và luồng khóa/đăng xuất. |
| NFR-SEC-004 | Dữ liệu nhập từ UI được kiểm tra kiểu, độ dài và miền giá trị trước khi ghi Repository. | Kiểm thử các form và các hàm miền. |

## Dữ liệu & lưu trữ (`DATA`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-DATA-001 | Xóa mềm với Thùng rác 90 ngày; dọn khi ứng dụng mở; chỉ xóa vĩnh viễn khi đã hết thời hạn hoặc người dùng chọn xóa vĩnh viễn. | Kiểm thử bản ghi 89/91 ngày. |
| NFR-DATA-002 | Dữ liệu chính nằm trong IndexedDB qua Repository phiên bản hóa; thời gian nghiệp vụ dùng `Asia/Ho_Chi_Minh`. | Kiểm tra schema object store và hàm chuyển đổi ngày/giờ. |
| NFR-DATA-003 | Không dùng localStorage làm kho nghiệp vụ chính. | Rà soát mã nguồn và dữ liệu khởi động. |
| NFR-DATA-004 | Migration IndexedDB phải tăng phiên bản schema và giữ dữ liệu cũ khi thay đổi cấu trúc. | Kiểm thử nâng phiên bản từ từng schema được hỗ trợ. |

## Đồng bộ & độ tin cậy (`SYNC`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-SYNC-001 | Đồng bộ Event dùng syncToken (xử lý 410 → đồng bộ lại toàn bộ) và etag/If-Match khi ghi; Task dùng updatedMin, đọc hết nextPageToken rồi mới cập nhật mốc. | Kiểm thử với Google sandbox. |
| NFR-SYNC-002 | Ghi Event lên Google bằng PATCH (không PUT) và chỉ gửi trường LichViet quản lý để không làm mất dữ liệu phía Google. | Không có trường Google nào bị xóa sau khi LichViet cập nhật. |
| NFR-SYNC-003 | Khi mất mạng/lỗi: tự thử lại (lùi dần) và cho làm mới thủ công; dữ liệu cục bộ không bị mất. | Mô phỏng ngắt mạng giữa chừng. |

## Bảo trì & chất lượng mã (`MNT`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-MNT-001 | DESIGN.md là nguồn duy nhất của token thiết kế; tokens.css sinh tự động, không sửa tay. | npm run tokens sinh ra tệp giống hệt tệp đã commit. |
| NFR-MNT-002 | TypeScript strict; build (tsc -b && vite build) không lỗi. | npm run build thành công. |
| NFR-MNT-003 | Truy vết hai chiều Story ↔ FR ↔ Test case bằng mã ID ổn định. | Không có FR nào thiếu test case; không có story nào thiếu FR. |

## Hạ tầng (`HOST`)

| Mã | Yêu cầu | Cách đo |
|---|---|---|
| NFR-HOST-001 | v1 là ứng dụng tĩnh triển khai trên GitHub Pages; không yêu cầu server runtime, PHP, MySQL hoặc cron. | Build production và kiểm thử đường dẫn asset trên GitHub Pages. |

## Tài liệu tham khảo

- R9 — WCAG 2.2 — SC 1.4.3 Contrast (Minimum)

Đường dẫn đầy đủ: [Techstack — Tài liệu tham khảo](../04-architecture/Techstack.md#tài-liệu-tham-khảo).

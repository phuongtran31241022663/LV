# Quy ước đặt tên và thiết lập dự án

> **Cập nhật:** 18/12/2026 · **Liên quan:** [AGENTS](../../AGENTS.md) · [Techstack](../04-architecture/Techstack.md)

Một trang để mọi người (và AI) viết code, đặt tên, cấu hình giống nhau. Phần có chữ *(đề xuất)* là gợi ý chưa được chủ dự án duyệt; còn lại mô tả đúng điều dự án đang làm.

## 1. Thiết lập

| Mục | Giá trị |
|---|---|
| Node / trình quản lý gói | Node 22, **npm** (không dùng pnpm) |
| TypeScript | `strict`, target ES2022 |
| Múi giờ | Cố định `Asia/Ho_Chi_Minh` (UTC+7); chạy test logic với `TZ=Asia/Ho_Chi_Minh` |
| Ngôn ngữ | Giao diện và tài liệu bằng tiếng Việt; mã (tên biến, hàm) bằng tiếng Anh |
| Định dạng hiển thị | Ngày `dd/MM/yyyy`, 24 giờ, tuần bắt đầu Thứ Hai |
| Giao diện | Bo góc 8px, chuyển động 250ms, lưới 8pt, không nhãn thừa |
| Cấu hình tĩnh | Sao chép `.env.example` thành `.env`, không commit `.env` |
| Biến Google công khai | `VITE_GOOGLE_CLIENT_ID`; Token model không dùng redirect URI hay client secret |
| Không đưa vào git | `node_modules`, `dist`, `_pack`, `.env`, `*.log`, `*.tsbuildinfo` |

Lệnh thường dùng: `npm install` · `npm run dev` · `npm run build` · `npm run tokens` · `npm run design:lint` · `npx vitest run`.

## 2. Đặt tên file và thư mục

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Component React | `PascalCase.tsx` | `CalendarGrid.tsx`, `TaskFormDialog.tsx` |
| Hook | `useTênHook.ts`, hàm `useXxx` | `useNow.ts`, `useCalendarStore` |
| Logic, tiện ích | `camelCase.ts` | `countdown.ts`, `taskStore.ts` |
| Test | cạnh file được test, đuôi `.test.ts(x)` | `logic.test.ts` |
| Thư mục mã | chữ thường, theo vai trò | `components/calendar/`, `lib/`, `shared/` |
| Tài liệu | `PascalCase.md` hoặc `CHỮ-HOA.md` cho file gốc | `Experience.md`, `README.md`, `SRS.md` |
| Thư mục tài liệu | `NN-tên-thường` | `02-requirements/` |
| File gửi cho người khác | chỉ chữ, số, dấu cách, `. _ -` | `Report final.pdf` |

## 3. Đặt tên trong code

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Biến, hàm | `camelCase` | `getTaskStatus`, `dueDate` |
| Kiểu, interface | `PascalCase` | `CalEvent`, `RecurrenceRule` |
| Hằng số | `UPPER_SNAKE_CASE` | `DEFAULT_CALENDARS` |
| Khóa/phân đoạn IndexedDB | `lichviet.<tên>.v<số>`; đổi hình dạng dữ liệu thì tăng số | `lichviet.events.v1` |
| Ngày | chuỗi `YYYY-MM-DD` | `"2026-12-14"` |
| Giờ trong ngày | số phút từ 00:00 | `870` = 14:30 |
| Mốc tuyệt đối | mili-giây epoch | `createdAt`, `deletedAt` |
| Màu, khoảng cách, chữ | dùng tên ngữ nghĩa, không gõ mã hex | `bg-panel`, `text-fg`, `bg-action` |

Mỗi thành phần có lời chú thích ngắn khi quy tắc không hiển nhiên (ví dụ nửa đêm, múi giờ, ranh giới quá hạn).

## 4. Cơ sở dữ liệu

Kho cục bộ dùng IndexedDB, dữ liệu thực thể đi qua `Repository`.

| Loại | Quy ước |
|---|---|
| Thực thể | Tên PascalCase trong TypeScript; lưu thành object/record |
| Trường | camelCase; thời gian bản ghi `createdAt`, `updatedAt`, `deletedAt` |
| Ngày | Chuỗi `YYYY-MM-DD` |
| Giờ trong ngày | Số phút từ 00:00 |
| Mốc tuyệt đối | Epoch millisecond |
| ID Google | Được lưu kèm thực thể qua trường `googleId` hoặc trường miền rõ ràng |

## 5. API

V1 không có API REST tự viết hoặc backend.

Tích hợp Google dùng Google Identity Services Token model và API trực tiếp từ trình duyệt. JSON trả/nhận Google giữ theo dạng tài nguyên Google và được ánh xạ sang kiểu dữ liệu LichViet tại adapter. Access token chỉ ở bộ nhớ phiên.

## 6. Mã định danh trong tài liệu

| Mã | Nghĩa | Ví dụ |
|---|---|---|
| `CAL`/`EVT`/`REM`/`DSP`/`TSK`/`ACT`/`SYN`/`SET`/`CDN` + số | User story | `TSK-05` |
| `FR-<nhóm>-<số>` | Yêu cầu chức năng | `FR-EVT-011` |
| `NFR-<nhóm>-<số>` | Yêu cầu phi chức năng | `NFR-SEC-002` |
| `BR-<số>` | Quy tắc nghiệp vụ | `BR-06` |
| `TC-<nhóm>-<số>` | Test case | `TC-TSK-005` |
| `LG-<số>`, `ST-<số>` | Kiểm tra tự động rời trong `evidence/` | `LG-05` |

Việc chưa làm và câu hỏi mở **chỉ** ghi ở [TODO.md](TODO.md), không rải trong tài liệu khác.

## 7. Git *(đề xuất)*

- Commit ngắn, tiếng Việt, dạng `loại: nội dung` (`feat`, `fix`, `docs`, `test`, `chore`). Ví dụ: `fix: quá hạn Task chỉ-ngày tính từ 00:00 ngày kế tiếp`.
- Một commit một việc; không trộn sửa tài liệu với sửa code lớn.
- Không commit `.env`, mật khẩu, token Google.

## 8. Viết tài liệu

Ngắn, câu đủ ý; ưu tiên bảng và danh sách ngắn; mỗi file một mục đích; không chép lại điều đã có ở file khác, hãy dẫn link. Chỉ ghi "đã kiểm tra/đạt" cho điều đã chạy thật.

**Khung một file `.md`** (theo thứ tự):

| Phần | Quy tắc |
|---|---|
| Tiêu đề `#` | Một tiêu đề duy nhất. |
| Metadata | Một dòng ngay dưới tiêu đề: `> **Cập nhật:** dd/MM/yyyy · **Liên quan:** …`. Sửa file thì sửa ngày. `DESIGN.md` có thêm YAML đầu file cho công cụ; không đụng vào. |
| Mục lục | Chỉ file từ khoảng 900 từ và 6 mục `##` trở lên (FR, NFR, SRS, User-Stories, DESIGN, LLD, Test-Cases). **Không gõ tay**: nằm giữa hai dòng chú thích HTML `toc` mở và đóng (có sẵn trong file), cập nhật bằng `node scripts/build-toc.mjs`. Data-Dictionary có danh sách bảng riêng. |
| Thân bài | Phần phải đọc để hiểu. |
| Phụ lục | Mục `## Phụ lục A. …` cuối thân bài, chỉ cho nội dung để tra cứu (bảng enum, bảng truy vết). Không tạo phụ lục rỗng. |
| Tài liệu tham khảo | Danh sách đầy đủ **chỉ** ở [Techstack](../04-architecture/Techstack.md#tài-liệu-tham-khảo), mã `R<số>`. File khác ghi mục `## Tài liệu tham khảo` ngắn, nêu mã đã dùng. |

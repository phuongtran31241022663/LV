# AGENTS.md

> **Cập nhật:** 24/12/2026 · **Liên quan:** [Quy ước](docs/01-project/CONVENTIONS.md) · [TODO](docs/01-project/TODO.md) · [QA](QA/README.md)

Tài liệu này là ngữ cảnh bắt buộc cho AI Coding Agent khi thao tác trên repository. Đọc ngắn, làm đúng phạm vi, không chọn thay chủ dự án.

## 0. Bắt buộc: tự phản biện trước khi làm

Áp dụng cho **mọi việc** trong dự án: code, sửa lỗi, kiến trúc, giao diện, tài liệu, test, quy trình, kể cả quy tắc này và đề xuất của Agent trước đó. Trước khi làm, trả lời:

1. **Còn cách nào khác?** Nêu ít nhất một phương án khác, kể cả "không làm" hoặc dùng thứ đã có.
2. **Đã tối ưu chưa?** So theo rủi ro dữ liệu, công sức, độ phức tạp thêm vào và khả năng đảo ngược.
3. **Tại sao làm thế?** Dẫn căn cứ: yêu cầu (FR/BR/ADR), mã nguồn hoặc kết quả chạy. Không có căn cứ thì ghi là giả định.
4. **Có thực sự hiệu quả không?** Định trước cách chứng minh (test đỏ trước, xanh sau; thao tác thật; số đo). Chưa chạy thì ghi "chưa kiểm".
5. **Đánh đổi gì?** Nêu phần còn hở và trường hợp chưa xử lý.

Độ sâu tương xứng với rủi ro: sửa chính tả chỉ cần tự rà; việc đụng dữ liệu, đồng bộ, bảo mật hoặc khó đảo ngược phải ghi ra trong báo cáo (và ADR nếu là quyết định kiến trúc). Phản biện không cho phép tự chốt thay chủ dự án (§5).

## 1. Tài liệu liên quan

| Cần biết | Đọc |
|---|---|
| Sản phẩm và mục tiêu | [PRD](docs/01-project/PRD.md) |
| Kiến trúc và cấu trúc đích | [ARCHITECTURE](docs/04-architecture/ARCHITECTURE.md) |
| Lộ trình G0–G14 | [ROADMAP](docs/01-project/ROADMAP.md) |
| Việc chưa làm, câu hỏi mở | [TODO](docs/01-project/TODO.md) |
| Quy tắc đặt tên và thiết lập | [CONVENTIONS](docs/01-project/CONVENTIONS.md) |
| Quy tắc nghiệp vụ | [SRS §6](docs/02-requirements/SRS.md#6-quy-tắc-nghiệp-vụ) |
| Thiết kế giao diện | [DESIGN](docs/03-experience/DESIGN.md) |

### Theo việc đang làm

| Việc | Đọc trước | Chứng minh bằng |
|---|---|---|
| Sửa lỗi, đổi hành vi | [FR](docs/02-requirements/FR.md), [SRS §6](docs/02-requirements/SRS.md#6-quy-tắc-nghiệp-vụ), [Test-Cases](docs/07-testing/Test-Cases.md) | Test đỏ trước, xanh sau |
| Chuỗi lặp, ngày giờ | BR-01, BR-07, BR-08; `src/lib/rrule.ts`, `src/domain/seriesEdit.ts` | `npm run test:tz` |
| Dữ liệu lưu, sao lưu, đồng bộ Drive | `src/domain/entities.ts`, `src/data`, [ADR 007](ADR/007-drive-appdata-sync.md) | Test dữ liệu cũ vẫn đọc được, test merge |
| Đồng bộ Google | [ADR 005](ADR/005-google-sync-v1.md), [ADR 006](ADR/006-google-token-memory-only.md); `src/lib/googleSync.ts` | Unit test; chưa thử tài khoản thật thì ghi rõ |
| Giao diện | [DESIGN](docs/03-experience/DESIGN.md) | `npm run design:lint`, Playwright trong `tests/e2e` |
| Tài liệu | §6 | `npm test` (`src/docs.consistency.test.ts`) |

Không dùng làm căn cứ cho v1: [API-Specification](docs/06-interface/API-Specification.md), [Database-Design](docs/05-data/Database-Design.md), [Schema](docs/05-data/Schema.md), [Data-Dictionary](docs/05-data/Data-Dictionary.md) (thiết kế PHP/MySQL đã bỏ).

### Khi các nguồn mâu thuẫn

1. Quyết định mới nhất của chủ dự án thắng; ghi lại vào tài liệu liên quan.
2. BR và FR nói điều **phải** đúng; mã chỉ nói điều **đang** xảy ra. Mã trái BR/FR là lỗi: sửa mã hoặc ghi vào TODO, không sửa yêu cầu cho khớp mã.
3. Hai yêu cầu trái nhau, hoặc yêu cầu trái với khả năng thật của nền tảng ngoài: dừng và hỏi.

## 2. Kiến trúc bắt buộc

- React 19 + Vite + TypeScript strict. Mã hiện nằm ở `src/components`, `src/lib`, `src/domain`, `src/data`; cấu trúc đích ở [ARCHITECTURE](docs/04-architecture/ARCHITECTURE.md). Không tự di chuyển tệp.
- Lịch và sự kiện lặp làm giống Google Calendar và khớp API của nó (chủ dự án, 24/12/2026). Chưa rõ Google làm thế nào thì tra tài liệu chính thức và dẫn liên kết; khác với BR/FR thì hỏi.
- Dữ liệu chính nằm IndexedDB qua interface `Repository`; giao diện không truy cập IndexedDB trực tiếp.
- Không dùng backend PHP, MySQL/MariaDB, localStorage làm kho chính hoặc InfinityFree trong v1.
- Google sync dùng Google Identity Services Token model và Google APIs trực tiếp ([ADR 005](ADR/005-google-sync-v1.md), [ADR 006](ADR/006-google-token-memory-only.md)); triển khai theo G12.
- Dùng trên Android và Windows: dữ liệu khớp giữa các máy qua tệp trong Drive `appDataFolder` ([ADR 007](ADR/007-drive-appdata-sync.md)); ứng dụng là PWA chạy offline ([ADR 008](ADR/008-pwa-offline.md)); theo G14.
- Dựng tĩnh và triển khai GitHub Pages; không có cron, webhook hoặc server runtime.
- Giờ nghiệp vụ cố định `Asia/Ho_Chi_Minh`; giao diện tiếng Việt.

## 3. Lệnh phát triển

Khi repo G1 đã có package manifest:

```bash
npm install
npm run dev
npm run build
npm test
npm run tokens
npm run design:lint
npx vitest run
npm run typecheck    # tsc -b, gồm cả file test
npm run test:tz      # vitest ở Asia/Ho_Chi_Minh và UTC
npm run test:qa      # test của bộ điều phối QA
```

Luôn chạy lệnh phù hợp với thay đổi. Không báo đã đạt nếu chưa chạy thực tế.

## 4. Quy chuẩn code

- TypeScript strict; không dùng `any` nếu có thể biểu đạt bằng kiểu rõ.
- Mã tách theo chức năng; logic thuần ở `domain/`, không import React.
- UI dùng token/lớp ngữ nghĩa, không gõ mã màu hex trong component.
- File giao diện PascalCase; hook `useXxx.ts`; logic tiện ích camelCase; test cạnh file được test.
- Bo góc 8 px, chuyển động 250 ms; hỗ trợ `prefers-reduced-motion`.
- Trạng thái quá hạn của Task là giá trị tính ra, không lưu.
- Xóa là soft delete 90 ngày; Task con chỉ một cấp.

## 5. Ranh giới làm việc

- Câu hỏi chưa chốt nằm ở `TODO.md`; hỏi chủ dự án, không tự chọn thay.
- Đầu và cuối phiên, kiểm tra [MEMORY](MEMORY.md); cập nhật MEMORY sau khi hoàn thành công việc đáng ghi nhớ.
- Ghi suy nghĩ tạm vào [SCRATCHPAD](SCRATCHPAD.md); không đưa secret hoặc dữ liệu nhạy cảm vào file.
- Câu hỏi chỉ trong phiên ghi vào [QUESTIONS](QUESTIONS.md); câu hỏi lâu dài chuyển sang [TODO](docs/01-project/TODO.md).
- Không tạo backend hay tài liệu API cũ trong khi chưa đổi kiến trúc.
- Không sửa `DESIGN.md` token trực tiếp nếu phải sinh `tokens.css`; sửa nguồn rồi chạy `npm run tokens`.
- Không commit `.env`, API key, token OAuth, khóa bí mật hoặc dữ liệu lịch.
- Không sửa file hạ tầng ngoài yêu cầu.
- Không thêm tính năng ngoài FR, thư viện mới hoặc quyền OAuth mới khi chưa được đồng ý. Đổi dạng dữ liệu đã lưu thì dữ liệu cũ vẫn phải đọc được và có test.
- Không rải việc chưa làm hoặc câu hỏi mở vào tài liệu khác.
- Báo cáo lỗ hổng theo [SECURITY](SECURITY.md); không đăng exploit hoặc dữ liệu nhạy cảm lên Issue công khai.

## 6. Quy tắc tài liệu

- Mỗi file đổi thì cập nhật metadata ngày và [CHANGELOG](CHANGELOG.md).
- File dài có mục lục thì chạy `node scripts/build-toc.mjs`.
- Thay story/FR thì cập nhật tài liệu tương ứng; thay quy tắc thì cập nhật SRS.
- Chỉ ghi đã kiểm tra/đạt sau khi lệnh hoặc test thực sự được chạy.

## 7. Cách trả lời

1. Nêu giả định hoặc nghi ngờ chính.
2. Chọn cách hiểu hợp lý nhất rồi làm hoặc nêu phần cần chốt.
3. Trả lời đúng trọng tâm; không bịa kết quả, ngày hoặc số liệu.
4. Với thay đổi có rủi ro: nêu phương án đã chọn, phương án đã bỏ và bằng chứng hiệu quả (§0).
5. Sửa nhiều nhóm việc: làm xong một nhóm thì dừng, báo cáo, chờ chủ dự án rồi mới làm nhóm tiếp.
6. Khẳng định về mã kèm tệp và tên hàm (hoặc dòng); về nền tảng ngoài kèm liên kết chính thức. Không tìm thấy thì nói không tìm thấy.
7. Thay đổi đụng dữ liệu hoặc đồng bộ: nhờ một phiên hoặc model khác, không kèm kết luận của mình, rà lại ([PROMPTS](PROMPTS.md)). Không làm được thì ghi "chưa rà độc lập".
8. Bị chỉ ra hiểu sai: thêm test (ưu tiên) hoặc một quy tắc ngắn ở đúng một chỗ để không lặp lại.

## 8. SQA/QC tự động

Khi người dùng nói "qa", "chạy qa", "tiếp tục qa", "sqa/qc", hoặc khi prompt yêu cầu làm đúng `QA/PROTOCOL.md`:

1. Đọc [QA/PROTOCOL.md](QA/PROTOCOL.md). Không chờ người dùng dán prompt từng vai trò.
2. Chạy `npm run qa:next` để biết phase hiện tại, đọc file vai trò được chỉ định trong `QA/roles/`, thực hiện, rồi `npm run qa:complete -- <id>`.
3. Lặp cho tới khi `qa:next` thoát mã 2 (xong), 3 (chờ chủ dự án duyệt sửa lỗi) hoặc 4 (phase kẹt). Không hỏi "có tiếp tục không".
4. Phase 01–11 và 13 là **Audit**: không sửa business logic (`qa:complete` kiểm tra). Chỉ Phase 12 được sửa code, và chỉ lỗi chủ dự án đã duyệt.
5. Không sửa `QA/STATE.json`, `QA/PROTOCOL.md`, `QA/phases.json`, `QA/roles/**`, `scripts/qa*.mjs`.

Hướng dẫn cho người dùng: [QA/README.md](QA/README.md).

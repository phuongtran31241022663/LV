# Prompt chuẩn

> **Cập nhật:** 24/12/2026

## Bắt đầu phiên làm việc

```text
Đọc README.md, AGENTS.md, MEMORY.md, ROADMAP.md và TODO.md.
Không làm việc ngoài giai đoạn hoặc quyết định đã chốt.
Trước khi sửa, nêu giả định chính và trạng thái file cần đổi.
```

## Viết tính năng

```text
Đọc SRS §6, FR, ARCHITECTURE và TODO liên quan.
Triển khai bằng TypeScript strict; logic thuần ở domain/ và ghi dữ liệu qua Repository.
Thêm test hẹp cho quy tắc nghiệp vụ thay đổi.
Chạy build/test phù hợp; không báo đã đạt nếu chưa chạy.
```

## Cập nhật tài liệu

```text
Sửa metadata ngày, tài liệu hành vi tương ứng và CHANGELOG.
Việc chưa làm hoặc câu hỏi chưa chốt chỉ ghi ở TODO.md.
Chạy node scripts/build-toc.mjs nếu file có mục lục.
```

## Giao một việc

Điền đủ bốn dòng; dòng nào chưa biết thì ghi "chưa biết".

```text
Việc: <một câu>.
Dựa trên: <FR/BR/tệp>.
Đạt khi: <điều nhìn thấy hoặc chạy được, ví dụ: bấm Hoàn tác thì công việc hiện lại>.
Không được: <ví dụ: đổi dạng dữ liệu, thêm thư viện>.
Chỗ nào không có căn cứ thì nói là giả định, đừng đoán.
```

## Rà soát độc lập

Dùng phiên hoặc model khác; không đưa kết luận của người đã sửa.

```text
Đọc AGENTS.md rồi rà diff sau. Yêu cầu liên quan: <FR/BR>.
Tìm trường hợp làm mất hoặc sai dữ liệu. Mỗi phát hiện kèm tệp, hàm và các bước tái hiện.
Chưa tái hiện được thì ghi là nghi ngờ. Không tìm thấy gì thì nói đã kiểm những gì.
```

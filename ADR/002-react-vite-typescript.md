# 2. Dùng React, Vite và TypeScript strict

> **Cập nhật:** 18/12/2026 · **Trạng thái:** Đã chấp nhận

## Bối cảnh

Dự án cần ứng dụng web responsive, có kiểm tra kiểu, build nhanh và xuất site tĩnh.

## Quyết định

Dùng React 19, Vite, TypeScript strict và npm.

## Lý do

- Tái sử dụng kinh nghiệm và component mẫu của bản cũ.
- TypeScript strict giảm lỗi ranh giới dữ liệu.
- Vite xuất bundle tĩnh phù hợp GitHub Pages.

## Hệ quả

- Cấu trúc theo `src/app`, `src/features`, `src/domain`, `src/data` và `src/test`.
- Không cần framework full-stack.

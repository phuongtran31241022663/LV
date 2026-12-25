# 1. Dùng IndexedDB làm kho dữ liệu cục bộ

> **Cập nhật:** 18/12/2026 · **Trạng thái:** Đã chấp nhận

## Bối cảnh

Ứng dụng cần lưu Calendar, Event, Task, Activity, Thùng rác và cài đặt trên một trình duyệt mà không phụ thuộc server.

## Quyết định

Dùng IndexedDB qua interface `Repository`; không để giao diện gọi IndexedDB trực tiếp.

## Lý do

- Hỗ trợ dữ liệu lớn hơn localStorage.
- Có transaction, migration và truy cập bất đồng bộ.
- Repository giữ ranh giới để thay adapter khi cần.

## Hệ quả

- Cần migration theo version.
- Cần xử lý bộ nhớ đầy hoặc IndexedDB bị chặn.
- Xóa dữ liệu là soft delete 90 ngày.

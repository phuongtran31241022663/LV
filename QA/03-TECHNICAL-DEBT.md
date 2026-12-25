# Technical Debt Register

> **Cập nhật:** 21/12/2026 · **Phase:** 03 · **Chế độ:** AUDIT

Danh sách này chỉ giữ debt có tác động thực tế hoặc làm giảm khả năng phát hiện lỗi; không biến mọi khác biệt phong cách thành issue. Các mục có ID `QA-NNN` đều có một dòng tương ứng trong `QA/04-ISSUE-TRACKER.md`.

| ID | Mức | Debt | Bằng chứng | Tác động | Hướng xử lý | Trạng thái |
|---|---|---|---|---|---|---|
| QA-006 | Medium | Asset PWA khai báo nhưng không có trong `public/` | `vite.config.ts:15,27-29`, `index.html:9-11`, `Get-ChildItem public` chỉ ra `favicon.svg`; regression expected fail | Cài PWA/manifest thiếu icon và có URL 404 | Bổ sung asset được kiểm bản quyền hoặc chỉnh manifest/HTML rồi test build + browser | Open |
| QA-008 | Low | Strict compiler chưa bật unused checks | `tsconfig.json:15-16` | Dead code có thể lọt qua typecheck | Bật theo đợt, sửa warning, giữ CI typecheck | Open |
| QA-009 | Medium | Composition root và component lớn | File size scan: `App.tsx` 34.7 KB, `CalendarGrid.tsx` 31.5 KB, `TasksWorkspace.tsx` 30.6 KB | Coupling cao, review/refactor dễ gây regression | Tách feature/hook theo boundary đã owner chốt; bổ sung component/E2E trước | Open |
| D-004 | Low | `as unknown as` ở boundary sanitize/merge/backup | `src/data/backup.ts:69`, `src/domain/merge.ts:135-177`, `src/data/driveSync.ts:126-130` | Giảm lợi ích static typing nếu schema đổi | Dùng typed store mapping/validators để thu hẹp assertion; ưu tiên sau P0 data QA | NOT TESTED as defect |
| D-005 | Low | 31 orphaned design tokens | `npm run design:lint`: 0 errors, 31 warnings | Token drift và khó biết token nào còn dùng | Xác định token contract rồi xóa/sử dụng; không sửa token trực tiếp trong audit | Open |
| D-006 | Medium | Test UI/runtime còn mỏng so với module lớn | 15 test files, `vitest.config.ts` chỉ include `src/**/*.test.ts`; không có Testing Library/coverage | Regression ở dialog/workspace có thể không bị bắt | Phase 09 xác định coverage và bổ sung test được phép | NOT TESTED |

## Phụ thuộc và thứ tự

QA-006 là debt có hành vi người dùng rõ nên ưu tiên trước. QA-008/QA-009 không được sửa tự phát trong Phase 03; QA-009 phụ thuộc quyết định QA-001. D-004/D-005/D-006 là cải tiến có thể đưa vào roadmap sau khi Phase 04–09 hoàn tất.

## Đánh giá hiện tại

- **PASS:** strict mode, build, typecheck và cleanup tĩnh cơ bản.
- **NOT TESTED:** memory profiler, bundle budget, browser resource loading thật, component coverage và dependency cycle runtime.
- **FAIL:** static asset consistency cho PWA — QA-006.

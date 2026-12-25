# Architecture Audit

> **Cập nhật:** 21/12/2026 · **Phase:** 02 · **Chế độ:** AUDIT

## 1. Kiến trúc thực tế

```text
main.tsx
  ├─ LoginGate
  ├─ RepositoryProvider ── IndexedDbRepository ── IndexedDB (stores + tombstones)
  └─ App.tsx
       ├─ components/* (UI, dialog, workspace)
       ├─ lib/* (React stores/hooks + domain-ish helpers + Google sync)
       ├─ data/backup + data/driveSync + data/driveAdapter
       ├─ domain/* (entities, validation, merge, syncTypes)
       └─ shared/calendarLayout

Google Identity Services token-in-memory
  ├─ Google Calendar/Tasks via lib/googleSync.ts
  └─ Drive appDataFolder foundation via data/driveAdapter.ts + driveSync.ts

Vite build ── Workbox service worker ── static hosting
```

Bằng chứng: `src/main.tsx:1-20`, `src/App.tsx:1-34`, `src/data/RepositoryProvider.tsx:1-60`, `src/data/IndexedDbRepository.ts:5-90`, `src/lib/pwa.ts:1-20`.

## 2. Đối chiếu với quyết định kiến trúc

| Quyết định | Bằng chứng code | Đánh giá |
|---|---|---|
| React/Vite/TS strict | `package.json`, `tsconfig.json`, `src/main.tsx`; `npm run build` | PASS |
| UI không gọi IndexedDB trực tiếp | UI import `useRepository`/store; adapter ở `src/data/`; `rg` không thấy UI gọi `indexedDB.open` | PASS bằng static review; runtime chưa test |
| Domain không import React | `src/domain/*.ts` chỉ import type/domain; import graph không cho thấy React từ domain | PASS bằng static review |
| IndexedDB qua Repository | `Repository.ts`, `RepositoryProvider.tsx`, `IndexedDbRepository.ts` | PASS bằng static review; migration fault cases NOT TESTED |
| Không backend v1 | ADR 003, `NFR.md:102`, Vite static build | PASS cho kiến trúc; tài liệu test di sản là QA-004 |
| Google token memory-only | `googleAuth.ts:5,58-80`; tests `googleAuth.test.ts` | PASS ở boundary code/unit; OAuth thật NOT TESTED |
| Drive appDataFolder | `driveAdapter.ts:25-158`, `driveSync.ts:270-340`, `driveSync.test.ts` | FAIL cho mức tích hợp sản phẩm: chưa có UI/hook gọi `syncDrive` (QA-002) |
| PWA offline | `vite.config.ts`, `src/lib/pwa.ts`, `tests/e2e/offline.spec.ts` | NOT TESTED trong phiên do E2E treo; build sinh service worker |

## 3. Boundary và coupling

### Điểm phù hợp

- `src/domain/merge.ts`, `syncTypes.ts`, `entities.ts`, `validation.ts` là TypeScript thuần, không phụ thuộc React.
- `Repository` tạo abstraction cho entity stores; `RepositoryProvider` là composition root của app.
- Google API nằm ở `googleAuth.ts`/`googleSync.ts`/`driveAdapter.ts`, thay vì component gọi `fetch` trực tiếp.
- `driveSync.ts` tái sử dụng `mergeSnapshots` và sanitize/rehydrate; token không nằm trong `SyncSnapshot` theo `src/domain/syncTypes.ts:12-30`.

### Rủi ro bảo trì

- `src/App.tsx` là composition root rất lớn, đồng thời điều phối view state, backup/import, Google integration, countdown và nhiều dialog. Đây là debt để Phase 03 đánh giá, chưa phải yêu cầu refactor tự động.
- `src/lib/` đang chứa cả React store (`useTaskStore`, `useCalendarStore`) và logic thuần (`tasks`, `date`, `rrule`, `countdown`), trong khi kiến trúc tài liệu mô tả `features/` và `domain/` tách rõ. Đây là phần của QA-001.
- `src/data/driveAdapter.ts` import `googleAuth` từ `lib`, còn `src/lib/googleSync.ts` import `Repository` từ `data`; đây là dependency hợp lý theo adapter hiện tại nhưng cần giữ vòng phụ thuộc một chiều và không đưa React vào domain.
- Chưa có module/hook lifecycle cho Drive sync trong `App.tsx`; code foundation không tự tạo tính năng người dùng. Đây là QA-002.

## 4. Luồng lỗi, transaction và mở rộng

| Khu vực | Quan sát | Trạng thái |
|---|---|---|
| IndexedDB open/migration | `DATABASE_VERSION = 2`, migration tạo stores; provider gọi `purgeExpired` khi mở | NOT TESTED dưới lỗi upgrade/blocked/quota |
| Repository writes | Adapter có các method typed; tombstone cùng transaction được mô tả trong ADR | NOT TESTED fault injection |
| JSON backup | `exportSnapshot`/`importSnapshot` tách khỏi Repository adapter | NOT TESTED conflict/tombstone semantics; Phase 04 |
| Google API | `googleFetch` có retry policy; `googleSync` xử lý fake 401/410 và LWW | Mocked tests PASS trong suite; real API NOT TESTED |
| Drive write conflict | ADR 007 đã ghi không có CAS nguyên tử và yêu cầu retry/merge; implementation cần phase 04/07 đối chiếu với contract | NOT TESTED |
| PWA update/offline | Workbox generateSW ở build; đăng ký service worker chỉ production | Build PASS; browser behavior NOT TESTED trong phiên |

## 5. Architecture findings

| ID | Severity | Status | Bằng chứng | Ảnh hưởng | Đề xuất |
|---|---|---|---|---|---|
| QA-001 | Medium | Open | Architecture docs/ADR yêu cầu `src/app`, `src/features`, `src/test`; source hiện tại dùng `App.tsx`, `components`, `lib`, không có các thư mục đó | Module ownership, onboarding và test placement không nhất quán | Owner chọn cập nhật tài liệu hoặc refactor có kế hoạch; audit không tự sửa |
| QA-002 | High | Open | `syncDrive` chỉ được định nghĩa trong `src/data/driveSync.ts:270` và test; không có caller UI/hook; TODO/ADR ghi UI/auto-sync còn mở | G14 chưa hoàn thành ở mức sản phẩm; data giữa Android/Windows chưa có nút/lifecycle sử dụng | Hoàn thiện integration sau khi chốt quyết định sync; thêm E2E và real-account test |

## 6. Điều đã xác minh và chưa xác minh

- **PASS:** static boundary review cho domain không import React, repository abstraction hiện hữu, token không nằm trong sync snapshot, build static không cần backend.
- **NOT TESTED:** circular dependency runtime, IndexedDB quota/blocked, crash recovery giữa nhiều store, real Drive concurrency, production GitHub Pages, browser matrix và device install.
- **Không kết luận:** L-03/L-04/L-05/L-06 là bug; các phase data/reliability phải tái hiện.

# Requirements Traceability Matrix

> **Cập nhật:** 21/12/2026 · **Phase:** 02 · **Chế độ:** AUDIT

`PASS` ở đây chỉ nghĩa là có đường truy vết tĩnh tương ứng; không thay cho acceptance/E2E. `NOT TESTED` nghĩa là có mã hoặc test tham chiếu nhưng chưa có bằng chứng đủ để kết luận behavior. `FAIL` dùng cho gap đã xác minh.

| Requirement / rule | Design / decision | Implementation | Test / evidence | Status |
|---|---|---|---|---|
| CAL-01…03 / FR-CAL | PRD, SRS §3, ADR 001 | `src/lib/store.ts`, `src/lib/calendars.ts`, `src/components/CalendarDialog.tsx`, `Sidebar.tsx` | `Test-Cases.md` CAL; unit suite | NOT TESTED |
| EVT-01…07 / BR-06…08 | SRS BR-06…08, ADR 001 | `src/components/calendar/*`, `src/lib/rrule.ts`, `src/lib/store.ts` | `src/lib/rrule.test.ts`, regression expected fail; Test-Cases EVT | NOT TESTED |
| REM-01…06 / BR-09…10 | SRS BR-09…10, ADR 005 | `src/lib/countdown.ts`, `src/lib/googleSync.ts`, Event form | `src/lib/countdown.test.ts`, Test-Cases REM | NOT TESTED |
| DSP-01…09 | SRS DSP, DESIGN | `src/App.tsx`, `src/components/calendar/CalendarGrid.tsx`, `calendarLayout.ts` | Test-Cases DSP; no full UI evidence | NOT TESTED |
| TSK-01…07 / BR-11…14 | SRS BR-11…14 | `src/lib/tasks.ts`, `taskStore.ts`, `TasksWorkspace.tsx`, `TaskFormDialog.tsx` | `src/lib/tasks.test.ts`, Test-Cases TSK | NOT TESTED |
| ACT-01…07 / BR-15 | SRS BR-15 | `src/lib/activityStore.ts`, `ActivityWorkspace.tsx` | `activityStore.test.ts`, Test-Cases ACT | NOT TESTED |
| TRS / BR-05 | ADR 001, ADR 007 tombstone rules | `src/data/IndexedDbRepository.ts`, `TrashWorkspace.tsx`, `Repository.ts` | no browser migration/fault evidence; Test-Cases TRS | NOT TESTED |
| SYN-01…07 / BR-16…20 | ADR 005/006, Google Token model | `src/lib/googleAuth.ts`, `googleSync.ts`, `useGoogleIntegration.ts` | `googleAuth.test.ts`, `googleFetch.test.ts`, `googleSync.test.ts`; fake API only | NOT TESTED |
| SET-01…03 / BR-01/02/24 | ADR 001/006, SRS §7 | `LoginGate.tsx`, `session.ts`, `settingsStore.ts`, `theme.ts` | `pinLockout.test.ts`, Test-Cases SET | NOT TESTED |
| CDN-01…02 / BR-21/22 | SRS BR-21/22 | `countdown.ts`, `CountdownWorkspace.tsx`, `TopHeader.tsx` | `countdown.test.ts`, Test-Cases CDN | NOT TESTED |
| UX-001…012 | DESIGN.md, FR UX | `src/components/*`, `src/index.css`, `tokens.css` | `design:lint` PASS 0 errors/31 warnings; UI behavior NOT TESTED | NOT TESTED |
| NFR-DATA / NFR-SEC | ADR 001/006, `NFR.md` | Repository, validation, PIN/token/backup code | Unit tests; no threat/fault/real browser evidence | NOT TESTED |
| NFR-HOST-001 | ADR 003/004, `NFR.md:102` | Vite static build, `vite.config.ts` | `npm run build` PASS; production Pages path not checked | NOT TESTED |
| G14 multi-device sync (ADR 007) | ADR 007, TODO G14 | `domain/merge.ts`, `data/driveSync.ts`, `data/driveAdapter.ts` | `merge.test.ts`, `driveSync.test.ts`, `driveAdapter.test.ts`; no caller/UI | FAIL — QA-002 |
| PWA offline (ADR 008) | ADR 008 | `src/lib/pwa.ts`, Vite PWA plugin, `tests/e2e/offline.spec.ts` | build generates SW; E2E attempt hung in Phase 01 | NOT TESTED |

## Orphan/mismatch summary

| Type | Evidence | ID/status |
|---|---|---|
| Requirement without complete implementation | G14 has foundation but no product caller/UI | QA-002 / Open |
| Requirement key ambiguity | Duplicate `FR-UX-005`; recurrence 730 semantics | QA-003/QA-005 / NeedsDecision |
| Test case outside current architecture | API/PHP/MySQL/InfinityFree cases despite no backend v1 | QA-004 / Open |
| Implementation with documented requirement | `src/domain/merge.ts`, `driveSync.ts` have ADR 007; no orphan finding | PASS static mapping |

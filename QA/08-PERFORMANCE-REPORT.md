# Performance Report

> **Cập nhật:** 21/12/2026 · **Phase:** 08 · **Chế độ:** AUDIT

## 1. Baseline đã đo

| Measurement | Value | Status / interpretation |
|---|---:|---|
| Vite modules transformed | 2,277 | PASS build evidence; not a user-perf threshold |
| Main JS asset | 435.10 kB raw / 123.96 kB gzip | Baseline; no NFR budget supplied |
| CSS asset | 55.37 kB raw / 10.34 kB gzip | Baseline |
| Workbox precache | 19 entries / 671.39 KiB | PASS build; runtime cache latency NOT TESTED |
| `npm run build` | exit code 0 | PASS |
| `npm run design:lint` | 0 errors, 31 warnings, 1 info | PASS lint; warnings are token hygiene |
| Time to interactive / LCP | no completed browser trace | NOT TESTED |
| 60 fps trace / memory | no profiler trace | NOT TESTED |

## 2. Static performance review

- `src/App.tsx` derives expanded recurrence, search results, countdown and reminders with `useMemo`, which avoids recomputing when declared inputs are unchanged.
- `CalendarGrid` does layout/position work for visible arrays, but there is no virtualization. Large Event/Task/Activity data sets and recurrence expansion are not measured.
- `expandRecurringEvents` calls `previewOccurrences` with a maximum of 730 occurrences for each recurring Event. This is a correctness risk already tracked as L-01/QA-005 and can also create CPU work for many long series.
- `IndexedDbRepository.list` loads an entire object store with `getAll()` (`IndexedDbRepository.ts:96-108`); trash/search views therefore have no pagination/index-range measurement.
- `App.tsx` filters Event/Task/Activity arrays for search on state changes. No benchmark exists for 10k+ records.
- Vite build includes all app code in one main JS chunk (`index-DN98i_py.js`); no route/feature code splitting is present. This is an optimization candidate, not a failure without a project NFR threshold.

## 3. Measurements not completed

| Scenario | Status | Reason |
|---|---|---|
| First contentful/interactive load on 320/1440 | NOT TESTED | Playwright E2E hung and no trace completed |
| 730 recurrence × many Events | NOT TESTED | No defined dataset/threshold or browser profiler |
| 1k/10k Tasks, Activities, trash | NOT TESTED | No seeded browser benchmark |
| Search latency | NOT TESTED | No performance trace |
| Memory after mount/unmount | NOT TESTED | No profiler |
| 60 fps sidebar/calendar interaction | NOT TESTED | No trace |
| IndexedDB quota/large data | NOT TESTED | No fake/browser IDB performance harness |

## 4. Performance risks

No measured performance defect is added to the tracker in this phase. QA-009 remains maintainability/coupling debt; QA-006 remains an asset correctness issue. Before release, capture a repeatable trace with seeded data and define thresholds from NFR/product owner rather than inventing a PASS limit here.

## 5. Definition of Done

- Build and asset baseline recorded: **PASS**.
- Main data/UI/recurrence paths reviewed: **PASS** static review.
- Real TTI/LCP/fps/memory numbers: **NOT TESTED**.
- Optimization proposals tied to observed structure: **PASS**; no unmeasured claim of regression.

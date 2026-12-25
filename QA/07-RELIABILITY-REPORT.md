# Reliability Report

> **Cập nhật:** 21/12/2026 · **Phase:** 07 · **Chế độ:** AUDIT

## 1. Evidence

| Check | Result | Status |
|---|---|---|
| `npx vitest run` after reliability regression | 16 files; 81 pass; 7 expected fail; exit code 0 | PASS with open regressions |
| Google HTTP retry tests | 429/403 rate limit/503 GET/410 and POST no-retry cases pass | PASS for covered fake cases |
| Drive adapter duplicate selection | newest `modifiedTime` selected; duplicate count reported; no delete | PASS unit |
| Drive upload transient 503 | `QA-015` expected-fail: POST is attempted once and rejects | FAIL/open |
| Drive sync retry/no-file | `QA-012` expected-fail | FAIL/open |
| `npm run build`/Workbox | Earlier real run generated SW and 19 precache entries | PASS build artifact |
| `npm run test:e2e` | Chromium started but test did not complete; process was stopped | NOT TESTED |
| `npx playwright install --list` | failed with missing sandbox `ms-playwright/.links` path | NOT TESTED browser inventory |

## 2. Reliability observations

### Network and retry

`src/lib/googleAuth.ts` centralizes HTTP retry for GET/eligible methods and intentionally avoids POST retry because a server-side create may already have applied. Unit tests cover 429, `Retry-After`, rate-limit 403, 503 GET, POST 503 and 410. `src/data/driveAdapter.ts:46-88` has a separate GET retry helper, but `createFile`/`updateFile` at lines 96–158 call `fetch` directly once. `QA-015` records this as a reliability gap against ADR-007; a temporary upload failure can lose the sync attempt.

`QA-012` records a second Drive issue: a successful retry with no remote file still leaves `lastError` set and throws. A new user/device cannot create the first Drive file after that sequence.

### Offline and PWA

`vite.config.ts` configures Workbox `generateSW`, `navigateFallback`, cache cleanup and relative scope; `src/lib/pwa.ts:5-8` registers the service worker only in production. Build evidence is positive, but runtime offline reload and service-worker lifecycle were not completed in this environment. The only Playwright test covers PIN setup → reload → offline reload → unlock; it hung after starting in Phase 01. The static PWA icon gap is QA-006.

### Application lifecycle

Static review finds cleanup for intervals/listeners in `App.tsx`, `useGoogleIntegration.ts`, `TopHeader.tsx`, `Modal.tsx`, and `useDialogA11y.ts`. The RepositoryProvider closes the IndexedDB adapter on unmount. Visibility/sleep/wake, crash tab, and multi-tab conflict were not tested in a real browser.

### Data recovery

Phase 04’s fake-repository tests show QA-011 partial apply, QA-010 backup conflict and QA-012 stale retry error. No assertion here changes those IDs. Real quota/blocked/migration recovery is `NOT TESTED` because Vitest runs Node without `fake-indexeddb` and E2E did not complete.

## 3. Reliability findings

| ID | Severity | Status | Evidence | Impact | Safe repro / recommendation |
|---|---|---|---|---|---|
| QA-015 | Medium | Open | `src/data/driveAdapter.ts:96-158` has one-shot POST/PATCH; ADR-007 requires bounded retry/merge strategy; `driveAdapter.test.ts` expected-fail | Temporary upload/network failure loses sync attempt; user may need manual retry | Fetch mock returns 503 then 200; expected-fail test. Add idempotent retry/re-pull/merge policy before enabling user-facing Drive sync |
| QA-012 | Low | Open | `src/data/driveSync.ts:284-302`; Phase 04 test | Initial Drive creation can fail falsely after recoverable error | Clear `lastError` after successful attempt and test no-file path |
| QA-006 | Medium | Open | PWA icon references missing | Install/runtime asset requests can 404 | Fix assets/config and run browser install test |

## 4. Limitations

No real Google/Drive account, production HTTPS/Pages, Android/Windows device, Edge/Firefox/Safari or two-tab test was used. The report never declares those platforms supported. Missing browser tooling and the hung E2E are recorded as `NOT TESTED`, not passed.

## 5. Definition of Done

- Offline/PWA design and available retry logic assessed: **PASS** static/unit scope.
- Core offline browser scenario completed: **NOT TESTED** due hung E2E.
- Upload/retry issue reproduced: **PASS** via QA-015 expected-fail; QA-012 carried from Phase 04.
- Platform-specific result is separate and explicit: **PASS** in compatibility matrix.
- Recovery limits are visible and not hidden: **PASS** in recovery report.

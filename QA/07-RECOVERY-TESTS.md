# Recovery Test Log

> **Cập nhật:** 21/12/2026 · **Phase:** 07 · **Chế độ:** AUDIT

| ID | Scenario | Steps / evidence | Result |
|---|---|---|---|
| RCV-01 | Online first load → reload | Playwright test defines `page.goto`, PIN setup and reload; execution hung before final report | NOT TESTED |
| RCV-02 | Offline reload after service worker | `tests/e2e/offline.spec.ts` sets `context.setOffline(true)`, reloads and checks PIN/navigation | NOT TESTED — test did not complete |
| RCV-03 | Reconnect after offline | No completed browser run; no result inferred from `navigator.onLine` code | NOT TESTED |
| RCV-04 | Network error during Google GET | `googleFetch.test.ts`: 429/rate-limit 403/503 retry and eventual failure | PASS for fake HTTP cases |
| RCV-05 | Network error during Drive upload | Mock 503 then 200 in `driveAdapter.test.ts` | FAIL — QA-015 expected fail; only one POST |
| RCV-06 | Drive pull first error then empty remote | `data-integrity.regression.test.ts` with `maxRetries=2` | FAIL — QA-012 expected fail |
| RCV-07 | Sync apply store failure | Inject Event put failure after Calendar put | FAIL — QA-011 expected fail; partial state remains |
| RCV-08 | Backup import stale snapshot | Local newer record then old backup | FAIL — QA-010 expected fail |
| RCV-09 | IndexedDB migration v1→v2 | Need old-version DB fixture and browser IndexedDB | NOT TESTED; environment lacks fake/browser completion |
| RCV-10 | Quota exceeded / blocked database | Need browser fault injection | NOT TESTED |
| RCV-11 | Two tabs / concurrent Drive write | Need two browser contexts and Drive test double/account | NOT TESTED |
| RCV-12 | App update while editing | Need service-worker old/new versions and active form | NOT TESTED |
| RCV-13 | Timer/listener cleanup | Static review of effect cleanup in App, TopHeader, Modal, Google hook | PASS static review; profiler NOT TESTED |

## Safe recovery procedure for future run

1. Use a disposable Playwright context and seeded data, never user profile.
2. Start preview from a production build and wait for `navigator.serviceWorker.ready`.
3. Capture console/network/service-worker state before changing offline mode.
4. After failure, reload and compare only deterministic IDs/counts; save trace/video.
5. Restore network and verify no unexpected external request; close context.

## Gate status

Core browser recovery is **NOT TESTED**, not PASS. Fake HTTP recovery has known open failures QA-010/011/012/015. No phase is marked blocked because static/unit portions were executable; missing browser/device evidence remains explicit for final release.

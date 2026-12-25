# Compatibility Matrix

> **Cập nhật:** 21/12/2026 · **Phase:** 07 · **Chế độ:** AUDIT

`PASS` means the exact environment had a completed assertion. A build or static browser configuration does not turn an unrun browser/device into PASS.

| Platform / browser | Target scope | Available in this run | Result | Evidence / limitation |
|---|---|---|---|---|
| Chromium desktop (Playwright) | Smoke/offline | Chromium process started | NOT TESTED | `npm run test:e2e` hung after test start; stopped without assertion result |
| Chrome Windows | Supported target | No real Windows browser session | NOT TESTED | No device/session evidence |
| Chrome Android | Supported target | No Android device/emulator | NOT TESTED | Install/offline/viewport not run |
| Edge Windows | Supported target | Not installed/tested | NOT TESTED | Playwright config has only `chromium` project |
| Firefox desktop | Evaluation only | Not installed/tested | NOT TESTED | `npx playwright install --list` failed in sandbox path |
| Safari/macOS | Evaluation only | Not available | NOT TESTED | No macOS/WebKit session |
| Static production build | Host artifact | Available | PASS build-only | Vite/Workbox generated `dist/sw.js`; GitHub Pages URL/HTTPS not checked |
| Service worker | Production build | Build available | NOT TESTED runtime | `registerServiceWorker` is production-only; offline browser assertion did not complete |
| IndexedDB in browser | Local data | No completed browser run | NOT TESTED | No `fake-indexeddb`; migration/quota/multi-tab unverified |

## Compatibility risks

- Only Chromium is declared in `playwright.config.ts`; there is no automated Edge/Firefox/WebKit project.
- PWA manifest icon references are missing from `public/` (QA-006), so install UX is not compatible-ready even though the bundle builds.
- The app targets relative `base: "./"` and service-worker scope `./`; GitHub Pages path behavior needs a deployed smoke test.
- `Intl`/Date behavior outside Asia/Ho_Chi_Minh has not been validated; `npm run test:tz` is not a browser/device test.

## Conclusion

Supported-platform claims are **NOT TESTED** except for build artifact generation. Phase 13 must not use this matrix as evidence of cross-browser/device release.

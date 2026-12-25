# Security Assessment

> **Cập nhật:** 21/12/2026 · **Phase:** 06 · **Chế độ:** AUDIT

## 1. Phạm vi và lệnh

Đã đọc `SECURITY.md`, ADR 003/005/006/007/008, PIN/OAuth/backup/Drive code và test. Đã chạy static searches cho secret/token/storage/HTML injection và `npm audit --omit=dev --json`. Lệnh audit dependency không truy cập được registry do `getaddrinfo ENOTFOUND registry.npmjs.org`; kết quả là **NOT TESTED**, không phải “không có lỗ hổng”.

## 2. Controls đã xác minh

| Vùng | Bằng chứng | Trạng thái |
|---|---|---|
| PIN không lưu plaintext | `LoginGate.tsx:22-42,91-103`; chỉ lưu `pinSalt`/`pinHash` trong Settings | PASS static review |
| Salt ngẫu nhiên | `LoginGate.tsx:91`: `crypto.getRandomValues(new Uint8Array(16))` | PASS static review |
| KDF | `LoginGate.tsx:26-42`: PBKDF2 SHA-256, 120,000 iterations, 256 bits | PASS static review; strength/rate benchmark NOT TESTED |
| Lockout | `pinLockout.ts:3-35`; 5 lần, 30 giây; tests pass | PASS unit; multi-tab/clear-site-data NOT TESTED |
| Google access token memory-only | `googleAuth.ts:4-5,58-80,156`; `tokenInMemory` only | PASS static + token memory unit |
| Token expiry/revoke | `getGoogleAccessToken` clears near expiry; `revokeGoogleAccessToken` nulls before revoke | PASS static; real OAuth NOT TESTED |
| Backup redaction | `backup.ts:30-36`; regression test proves PIN null; Drive snapshot strips linkage | PASS unit |
| HTML/XSS sinks | `rg` found no `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`; user fields render as React text | PASS static review; browser CSP NOT TESTED |
| Network domains | GIS script and Google API/Drive URLs are visible in `googleAuth.ts`, `googleSync.ts`, `driveAdapter.ts` | PASS inventory; real network/consent NOT TESTED |
| PWA | Workbox precache/build; no CSP header/meta observed in `index.html` | NOT TESTED security headers |

## 3. Findings

### QA-013 — Medium — PIN lock is not data-at-rest protection

- **Attack surface:** IndexedDB Settings and `localStorage` lockout key on the same device.
- **Preconditions:** Attacker can read browser profile/IndexedDB or clear site data; no account compromise required.
- **Evidence:** `ADR/006-google-token-memory-only.md` explicitly says PIN is not a hardware security boundary; `SRS.md:91` BR-24 says it protects normal UI access; `LoginGate.tsx:22-42` uses a numeric 4–12 digit PIN with PBKDF2; `pinLockout.ts:6-35` stores failure state in localStorage.
- **Impact:** A copied IndexedDB can be attacked offline; clearing site data can reset the client-side lockout. It does not expose a plaintext PIN and does not contradict the documented local-only threat model, but it limits the security claim.
- **Safe reproduction:** Static inspection plus a disposable browser profile: store a lockout object, remove `lichviet.pinLockout`, call `loadPinLockout`, observe `NO_LOCKOUT`. No user data or real PIN used.
- **Mitigation:** Decide whether local UI lock is sufficient; if stronger protection is required, use a stronger secret/passphrase and/or encrypt data with a user-held key. Do not claim encryption from PBKDF2 hash alone.
- **Confidence:** High for the stated limitation; exploitability depends on threat model.
- **Status:** NeedsDecision, tracked in `QA/04-ISSUE-TRACKER.md`.

### QA-014 — Low — No private vulnerability reporting channel

- **Attack surface:** Security disclosure process.
- **Preconditions:** A reporter finds a vulnerability before a trusted private channel is published.
- **Evidence:** `SECURITY.md:9-13` says no private channel is officially available and points to TODO/owner contact.
- **Impact:** A report containing sensitive details may be sent to an unsafe location or delayed; this is process risk, not an application exploit.
- **Safe reproduction:** Read-only document review; no exploit required.
- **Mitigation:** Publish a verified private email/security contact and update `SECURITY.md` before release.
- **Confidence:** High.
- **Status:** NeedsDecision, tracked in tracker.

## 4. False positives / controls not claimed

- A token string in test fixtures (`"test-token"`) is not a secret; no `.env`/OAuth token was added to the repository.
- `localStorage` is used for view preferences and lockout, not as the business data store; this does not by itself violate ADR 001.
- React text rendering escapes user title/note/location fields; no HTML sink was found. This is a static review, not a browser exploit test.
- `drive.appdata` protects folder visibility from normal Drive UI, not Google’s ability to read data; ADR 007 already documents plaintext-at-rest in Drive. Real Drive permissions were not tested.

## 5. Untested security areas

| Area | Status | Reason |
|---|---|---|
| `npm audit` dependency advisories | NOT TESTED | registry DNS blocked |
| Real OAuth consent, origin, scope and token expiry | NOT TESTED | no Google test account/config |
| Multi-tab lockout/session bypass | NOT TESTED | browser E2E hung and no multi-context run completed |
| IndexedDB extraction/encryption | NOT TESTED | no real profile attack; architecture says not encrypted |
| CSP, security headers, HTTPS/GitHub Pages | NOT TESTED | no production deployment target in environment |
| Screen reader/browser security behavior | NOT TESTED | outside safe static review |

## 6. Security conclusion

No Critical/High vulnerability was confirmed in this phase. Token memory-only and backup redaction have positive evidence. QA-013 is a documented Medium limitation that requires owner risk decision; QA-014 is a Low process gap. “No vulnerability” is **NOT TESTED** for dependency, real OAuth, production headers and device attack surfaces.

## 7. Definition of Done

- Auth/PIN, OAuth, data boundaries and frontend sinks reviewed: **PASS** static scope.
- Dependency review attempted with evidence: **NOT TESTED** due registry DNS.
- Findings include attack surface, precondition, impact, evidence, safe repro, mitigation and confidence: **PASS** QA-013/014.
- False positives separated: **PASS** section 4.
- Release risks listed: **PASS** tracker and section 5.

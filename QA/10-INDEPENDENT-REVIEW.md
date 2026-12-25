# Independent QA Review

> **Cập nhật:** 21/12/2026 · **Phase:** 10 · **Chế độ:** AUDIT · **Reviewer:** independent adversarial pass

## 1. Phạm vi và phương pháp

Đã đọc các deliverable Phase 01–09, `QA/04-ISSUE-TRACKER.md`, `QA/00-KNOWN-LEADS.md`, source liên quan và test regression. Review không coi `it.fails` là PASS sản phẩm: nó chỉ chứng minh lỗi vẫn tái hiện và suite giữ được màu xanh theo PROTOCOL.

Các kiểm tra độc lập đã chạy:

| Lệnh | Kết quả |
|---|---|
| `npx vitest run src/data/data-integrity.regression.test.ts src/lib/pwa-assets.regression.test.ts src/data/driveAdapter.test.ts --reporter=verbose` | PASS harness; 3 files, 11 passed, 5 expected fail |
| `npm run build` | PASS; 2,277 modules, assets và service worker sinh được |
| `npm run design:lint` | PASS command; 0 errors, 31 warnings, 1 info |
| `npm run test:qa` | PASS; 25/25 QA harness tests |
| `rg -n "syncDrive|syncDrive\(" src` | Xác nhận QA-002: chỉ implementation và regression test, không có caller UI/hook |
| `npm test`, `npm run test:tz` | Đã chạy lại trong Phase 09: 16 files, 81 passed, 7 expected fail; cùng kết quả ở hai TZ |

## 2. Review theo vai trò

| Phase | Challenge | Kết luận độc lập |
|---|---|---|
| 01 Baseline | Số liệu có bị dùng như release evidence không? | Baseline ghi rõ E2E/real account/device là NOT TESTED. Một số số liệu lịch sử trong MEMORY/report cũ đã lỗi thời; không dùng chúng làm bằng chứng hiện tại. |
| 02 Requirements/architecture | Finding có đối chiếu code và docs không? | QA-001/002/004 có evidence cụ thể. QA-003/005 được giữ NeedsDecision, không tự chọn nghiệp vụ. QA-002 được xác nhận lại bằng caller search. |
| 03 Code quality | Build xanh có che asset lỗi không? | Có. `npm run build` PASS nhưng QA-006 regression vẫn expected fail; manifest có tham chiếu icon thiếu. QA-008/009 là debt hợp lý, không thổi phồng thành runtime bug. |
| 04 Data integrity | Regression có thực sự kiểm tra mất dữ liệu không? | QA-010/011/012 được tự chạy lại; mỗi test có setup → operation → read/assert. Các lỗi vẫn mở, không có bằng chứng fix. |
| 05 Functional | Unit pass có bị diễn giải thành UI pass không? | Không nên. Báo cáo giữ Calendar/Task/Trash/PIN/real sync/UI ở NOT TESTED; đây là giới hạn quan trọng cho gate. |
| 06 Security | Static controls có bị tuyên bố là secure tuyệt đối không? | Không. Token memory-only/redaction/PBKDF2 có evidence static/unit; audit dependency, OAuth thật, CSP, multi-tab và data extraction vẫn NOT TESTED. |
| 07 Reliability | Retry/recovery có đủ không? | Không đủ: QA-015 vẫn expected fail; QA-010/011/012 vẫn expected fail; browser/device/migration/quota/concurrency chưa chạy. |
| 08 UX/accessibility/performance | CSS/static review có bị nhầm với runtime conformance không? | Không. QA-016 và các matrix đều ghi rõ runtime NOT TESTED; build baseline chỉ là artifact evidence. |
| 09 Automation | Test count/coverage có trung thực không? | Count 16 files / 81 passed / 7 expected fail được xác nhận. Coverage provider thiếu, component/IndexedDB harness thiếu; QA-017/018 hợp lệ. Regression test QA-006 có thêm vấn đề setup dependency, QA-019. |

## 3. High/release-blocker verification

- **QA-002 (High, blocker):** `syncDrive` chỉ được export ở `src/data/driveSync.ts:270` và import trong regression test; không có caller trong UI/hook. Finding được xác nhận.
- **QA-010 (High, blocker):** `src/data/backup.ts:99-100` gọi `repository.put` trực tiếp trước khi so `updatedAt`; test `src/data/data-integrity.regression.test.ts:90-107` vẫn expected fail. Finding được xác nhận.
- **QA-006 (Medium, blocker):** build sinh manifest nhưng test `src/lib/pwa-assets.regression.test.ts:11-16` vẫn thấy icon thiếu; finding được xác nhận.

Không có finding Critical trong tracker. Không có finding nào được đánh dấu Fixed/Verified; Phase 13 chưa được phép coi các regression expected fail là đã xử lý.

## 4. Cross-role consistency

- Requirements/functional/architecture đều nhất quán rằng Drive user flow chưa hoàn chỉnh (QA-002).
- Data/reliability/automation đều nhất quán về ba lỗi dữ liệu QA-010/011/012 và upload retry QA-015.
- Security không phủ nhận giới hạn PIN; QA-013 vẫn cần quyết định threat model.
- Accessibility/responsive/performance không biến static evidence thành runtime PASS.
- Tracker là danh sách duy nhất; mọi finding được nhắc trong review đều có ID và dòng tracker.

## 5. Release readiness

Build và unit/data harness chạy được, nhưng còn hai blocker mở (QA-002, QA-006), một High data loss (QA-010), nhiều Medium/NeedsDecision, và bằng chứng browser/real integration còn thiếu. Phạm vi kiểm thử chưa đủ để chấp nhận release.

VERDICT: REJECTED

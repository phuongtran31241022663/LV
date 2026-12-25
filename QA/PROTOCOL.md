# Giao thức SQA/QC cho agent

> **Cập nhật:** 21/12/2026 · **Liên quan:** [README](README.md) · [AGENTS](../AGENTS.md) · [Phases](phases.json) · [Nghi vấn đã biết](00-KNOWN-LEADS.md)

Tài liệu bắt buộc cho AI agent (Codex, Claude Code, ...) khi làm việc SQA/QC. Người dùng **không** dán prompt từng giai đoạn:
mọi thứ agent cần nằm trong repo, tiến độ nằm trong `QA/STATE.json`, điều phối bằng `npm run qa:*`.

## 1. Khi nào áp dụng

Áp dụng khi người dùng nói "qa", "chạy qa", "tiếp tục qa", "sqa/qc", hoặc khi prompt do `npm run qa:auto` gửi tới.
Nếu không rõ có thuộc vòng này không thì **không** áp dụng và làm việc theo `AGENTS.md` như thường.

## 2. Vòng lặp (không cần hỏi người dùng giữa chừng)

```
npm run qa:next                 # nhận phase hiện tại (và chụp snapshot đầu phase)
→ đọc QA/roles/NN-*.md, thực hiện đầy đủ, tạo deliverable
npm run qa:complete -- NN       # kiểm tra deliverable, guard, lệnh test; đạt mới được coi là xong
```

| Mã thoát của `qa:next` | Nghĩa | Hành động của agent |
|---|---|---|
| 0 | Có phase cần làm | Làm phase đó |
| 2 | Toàn bộ vòng đã kết thúc | Báo kết quả, dừng |
| 3 | Chờ chủ dự án duyệt sửa lỗi (trước Phase 12) | Dừng, in hướng dẫn `qa:approve` |
| 4 | Một phase bị kẹt | Dừng, báo phase nào và vì sao |

- Chạy do `qa:auto` (mỗi phase một phiên mới): làm **đúng một** phase rồi dừng.
- Chạy tương tác (người dùng chỉ nói "qa"): lặp `qa:next` → làm → `qa:complete` cho tới khi mã thoát là 2, 3 hoặc 4. Không hỏi "có tiếp tục không?".
- Phase đang dở (`in_progress`) thì `qa:next` trả lại đúng phase đó; làm tiếp, không làm lại từ đầu.
- Không có người trả lời lúc chạy: ghi câu hỏi vào `QA/02-OPEN-DECISIONS.md`, chọn cách hiểu hợp lý nhất, **nêu rõ giả định** và tiếp tục.
  Ngoại lệ duy nhất là cổng duyệt trước Phase 12 (việc của chủ dự án).

## 3. Quy tắc chung (áp dụng cho mọi vai trò)

- Làm việc trực tiếp trên repository hiện tại, không chỉ phân tích tài liệu.
- Đọc `AGENTS.md`, `MEMORY.md`, `README.md`, `SPEC.md`, `docs/01-project/TODO.md` và tài liệu liên quan trước khi làm.
- Đối chiếu tài liệu với code thực tế; code không mặc nhiên đúng, tài liệu cũ không mặc nhiên còn hiệu lực. `MEMORY.md` có chỗ đã sai (xem §4).
- Không tự suy diễn yêu cầu nghiệp vụ chưa được xác nhận; không đổi kiến trúc, chức năng hoặc quyết định đã chốt.
- Mọi phát hiện phải có bằng chứng cụ thể (file:dòng, lệnh đã chạy kèm kết quả, test tái hiện).
- Không báo `PASS` nếu chưa chạy kiểm tra tương ứng. Chỉ dùng bốn trạng thái: `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`.
- Cấm skip test, vô hiệu hóa assertion, hạ tiêu chuẩn để che lỗi.
- Thiếu công cụ/môi trường (không có mạng, không có trình duyệt khác, không có tài khoản Google thử...) thì ghi rõ giới hạn và `BLOCKED`/`NOT TESTED`. Không giả vờ đã kiểm tra.
- Không thử nghiệm phá hủy trên dữ liệu người dùng thật; không tấn công tài khoản Google thật hoặc bên thứ ba; không đăng secret/exploit.
- Không đưa secret hoặc dữ liệu nhạy cảm vào bất kỳ file nào.
- Quy tắc tài liệu của `AGENTS.md` §6 vẫn áp dụng: file mới ghi `> **Cập nhật:** dd/mm/yyyy`, chỉ ghi "đã chạy/đạt" khi lệnh thực sự đã chạy.

## 4. Hiện trạng đã xác minh khi cài bộ QA (21/12/2026) — vẫn phải kiểm tra lại

| Mục | Kết quả đo | Ghi chú |
|---|---|---|
| `npm install` | Đạt, tạo `package-lock.json` | Bản zip gốc không có lock file |
| `npx tsc -b` / `npm run build` | **Đỏ** ở bản zip gốc: 7 lỗi kiểu trong `src/data/driveSync.test.ts`. Đã sửa (chỉ sửa kiểu trong test), build xanh | `MEMORY.md` ghi "build đạt" là **sai** ở thời điểm đó |
| `npm test` | 13 file, 78 test đạt ở `TZ=Asia/Ho_Chi_Minh` và `TZ=UTC` (nay thêm 2 test ở `rrule.regression.test.ts`) | `MEMORY.md` còn ghi số cũ (10 file/40 test) ở một dòng |
| E2E | 1 test `tests/e2e/offline.spec.ts` | Chưa có coverage tool, Testing Library, `fake-indexeddb`, lint script, CI |
| Đồng bộ Drive | **Lõi đã có** (`domain/merge.ts`, `data/driveSync.ts`, `data/driveAdapter.ts`, tombstone) + test đơn vị; **không có giao diện/hook nào gọi `syncDrive`** | Không coi là tính năng người dùng dùng được; chưa thử với Drive thật |
| Google Calendar/Tasks sync | Có mã và test với `fetch` giả | Chưa thử tài khoản Google thật |

Các nghi vấn lỗi đã gặp khi đọc code nằm ở [00-KNOWN-LEADS.md](00-KNOWN-LEADS.md). Đó là **giả thuyết cần xác minh**, không phải finding.

## 5. Chế độ Audit và Remediation

- **Audit** (Phase 01–11, 13): chỉ đọc, phân tích, kiểm thử, viết test và báo cáo. **Không sửa business logic.**
  `qa:complete` so sánh với snapshot đầu phase và từ chối nếu có file ngoài phạm vi cho phép (xem `allowSets` trong `phases.json`):
  báo cáo `QA/**`, file test (`*.test.ts(x)`, `tests/**`), `docs/07-testing/**`, `CHANGELOG/MEMORY/SCRATCHPAD/QUESTIONS`;
  phase 04–09 thêm `vitest.config.ts`, `playwright.config.ts`, `package.json`/lock (chỉ để thêm devDependency phục vụ test), `.github/**`.
- **Remediation** (Phase 12): chỉ sửa lỗi đã được chủ dự án duyệt bằng `npm run qa:approve`. Không mở rộng phạm vi.
- Mọi phase cấm sửa: `QA/PROTOCOL.md`, `QA/phases.json`, `QA/roles/**`, `QA/STATE.json`, `scripts/qa*.mjs`. **Không sửa `QA/STATE.json` bằng tay**; chỉ dùng lệnh `qa:*`.
- Agent không tự duyệt, không tự đóng lỗi `Verified` ở Phase 12, không tự đặt `Accepted-Risk` (cần chủ dự án chạy `qa:accept-risk`).

## 6. Issue Tracker: một bảng duy nhất

`QA/04-ISSUE-TRACKER.md` là nơi **duy nhất** chứa danh sách lỗi; `qa:*` đọc bảng này. Bảng markdown với các cột (thứ tự tùy ý, tên cột đúng như sau):

```
| ID | Severity | Status | Role | Title | Evidence | Repro test | Release blocker | Notes |
|---|---|---|---|---|---|---|---|---|
| QA-001 | High | Open | 04 | Chuỗi lặp hằng ngày biến mất sau 730 lần | src/lib/rrule.ts:327 | src/lib/rrule.regression.test.ts | yes | |
```

- `ID`: `QA-NNN`, cấp tuần tự, không tái sử dụng.
- `Severity`: `Critical`, `High`, `Medium`, `Low`, `Info`.
- `Status`: `Open`, `NeedsDecision` (chờ chủ dự án), `Fixed` (đã sửa, chờ xác minh), `Verified` (Phase 13 đã xác minh độc lập),
  `Rejected` (false positive, ghi lý do), `Duplicate` (ghi ID gốc), `Accepted-Risk` (chỉ có hiệu lực sau `qa:accept-risk`).
- Mọi finding trong báo cáo các vai trò phải có đúng một dòng ở đây. Báo cáo dùng lại ID này, không đặt ID riêng.

## 7. Test tái hiện lỗi

- Mỗi bug phải có test tái hiện chạy được (tạo dữ liệu → thao tác → kích hoạt lỗi → đọc lại → so với kỳ vọng).
- Lỗi **chưa sửa**: viết bằng `it.fails("QA-001: mô tả", ...)`. Suite vẫn xanh, và tự báo đỏ khi lỗi được sửa để buộc gỡ `.fails`.
  Có test đối chứng (cùng kịch bản nhưng đầu vào không kích hoạt lỗi) để chứng minh kỳ vọng đúng.
- Đặt tên `*.regression.test.ts` cạnh file được test (ví dụ `src/lib/rrule.regression.test.ts`). Có thể dùng `L-xx` của `00-KNOWN-LEADS.md` cho tới khi có ID `QA-NNN`.
- **Cấm** `it.skip`, `it.todo`, `describe.skip`, `xit`. `qa:complete` quét và từ chối ở phase 04, 05, 09, 12, 13.
- Lỗi không tái hiện được bằng test tự động: ghi `Repro test = none (lý do)` và mô tả bước tái hiện thủ công trong báo cáo.

## 8. Giới hạn vòng lặp và BLOCKED

- Mỗi phase được kiểm tra thất bại tối đa 3 lần; quá 3 thì phase `stuck`, vòng dừng chờ chủ dự án.
- Môi trường thật sự không cho phép làm (thiếu trình duyệt, không có mạng, không có tài khoản thử): tạo deliverable ghi rõ `BLOCKED` kèm lý do, rồi
  `npm run qa:block -- NN "lý do cụ thể"`. Vòng tiếp tục nhưng Phase 13 không được `DECISION: RELEASE` khi còn phase `blocked`.
- Không tự thêm phase, không lặp lại một phase đã `done`, không chạy "thêm một vòng cho chắc".

## 9. Điều kiện kết thúc (Final Quality Gate, Phase 13)

| Điều kiện | Yêu cầu |
|---|---|
| Critical defects | Không còn lỗi Critical chưa xử lý |
| High defects | Đã sửa hoặc có quyết định chấp nhận rủi ro của chủ dự án |
| Functional | Các luồng cốt lõi đạt |
| Data Integrity | Không còn lỗi mất hoặc hỏng dữ liệu chưa xử lý |
| Security | Không còn lỗ hổng nghiêm trọng chưa xử lý |
| Regression | Test liên quan và toàn bộ suite phù hợp đạt |
| Build | Build thành công |
| Documentation | Báo cáo và tài liệu được cập nhật |
| Review | Có xác nhận độc lập |

Phần chưa kiểm tra được ghi `NOT TESTED`/`BLOCKED`, không tự chuyển thành `PASS`. Không tuyên bố dự án "an toàn tuyệt đối" hoặc "không còn bug".
Kết luận Phase 10 chỉ là một trong `ACCEPTED`, `ACCEPTED WITH RISKS`, `REJECTED`, `BLOCKED` (dòng `VERDICT: ...`).
Quyết định Phase 13 là `DECISION: RELEASE` hoặc `DECISION: NO RELEASE`.

## 10. Giới hạn của cơ chế (nói thẳng)

- `qa:complete` kiểm tra **hình thức và ràng buộc máy kiểm được**: file tồn tại, đủ dài, không placeholder, có từ vựng trạng thái, snapshot guard, `tsc`/`vitest`, nhất quán VERDICT/DECISION với tracker.
  Nó **không** đánh giá chất lượng nội dung. Chất lượng do Phase 10 (reviewer độc lập) và chủ dự án đánh giá.
- Guard dựa trên băm file nên không cần git, nhưng agent có chủ ý vẫn có thể sửa `QA/STATE.json` bằng tay;
  `npm run qa:status -- --check` (chạy trong CI) phát hiện trường hợp phase "done" mà deliverable không còn hợp lệ.
- Agent tự chấm bài của chính mình luôn có thiên lệch; vì vậy `qa:auto` chạy mỗi phase trong một phiên agent riêng và Phase 10/13 đòi xác minh độc lập bằng cách chạy lại.

# Vòng SQA/QC của LichViet

> **Cập nhật:** 21/12/2026 · **Liên quan:** [PROTOCOL](PROTOCOL.md) · [AGENTS](../AGENTS.md)

Bộ 10 vai trò SQA/QC đã nằm sẵn trong repo (`QA/roles/`) cùng một bộ điều phối. Bạn **không** phải dán prompt cho từng giai đoạn.

## Chạy (đủ 3 lệnh)

```bash
npm run qa:auto                              # 1. chạy Phase 01 → 11 liên tục, mỗi phase một phiên agent mới
npm run qa:approve -- --all-critical-high    # 2. bạn duyệt danh sách lỗi sẽ được sửa (điểm dừng duy nhất)
npm run qa:auto                              # 3. chạy Phase 12 (sửa lỗi đã duyệt) và 13 (nghiệm thu, Release / No Release)
```

Xem tiến độ bất cứ lúc nào: `npm run qa:status`. Dừng giữa chừng rồi chạy lại `qa:auto` thì nó làm tiếp đúng chỗ dở.

### Chọn agent

`qa:auto` gọi lệnh trong biến môi trường `QA_AGENT_CMD`, mặc định `codex exec --full-auto`. Prompt được thêm làm đối số cuối.
Cờ dòng lệnh đổi theo phiên bản agent, nên kiểm tra bằng `codex exec --help` trên máy bạn, ví dụ:

```bash
QA_AGENT_CMD='codex exec --full-auto' npm run qa:auto
QA_AGENT_CMD='claude -p --permission-mode acceptEdits' npm run qa:auto
```

Windows PowerShell: `$env:QA_AGENT_CMD='codex exec --full-auto'; npm run qa:auto`.

### Hoặc không cần driver

Mở Codex/Claude Code trong thư mục dự án và chỉ cần nói **"qa"**. Agent đọc `AGENTS.md` → `QA/PROTOCOL.md` và tự lặp qua các phase.
Cách này dùng một cuộc hội thoại dài nên dễ tràn ngữ cảnh; `qa:auto` ổn định hơn.

## 13 phase

| Phase | Vai trò | Chế độ |
|---|---|---|
| 01 | QA Lead: hiện trạng, rủi ro, kế hoạch | Audit |
| 02 | Requirements & Architecture Auditor | Audit |
| 03 | Code Quality Reviewer | Audit |
| 04 | Data Integrity & Storage Tester (P0) | Audit |
| 05 | Functional QA | Audit |
| 06 | Security Tester | Audit |
| 07 | Reliability & Compatibility | Audit |
| 08 | Performance & Accessibility | Audit |
| 09 | Test Automation | Audit |
| 10 | Adversarial QA Reviewer (độc lập) | Audit |
| 11 | QA Lead: tổng hợp, danh sách đề xuất sửa | Audit |
| **cổng** | **Bạn chạy `qa:approve`** | |
| 12 | Remediation: sửa đúng lỗi đã duyệt | Remediation |
| 13 | Final Verification, `DECISION: RELEASE / NO RELEASE` | Audit |

Điều gì ngăn agent "tự khen": ở Audit, `qa:complete` từ chối nếu có file business logic bị sửa; deliverable phải đủ nội dung và không placeholder;
`tsc` và `vitest` phải xanh; không được skip test; `VERDICT`/`DECISION` phải nhất quán với Issue Tracker (không `ACCEPTED`/`RELEASE` khi còn Critical/High mở).
Giới hạn của cơ chế này ở [PROTOCOL §10](PROTOCOL.md).

## Lệnh khác

| Lệnh | Dùng khi |
|---|---|
| `npm run qa:approve -- --ids QA-001 QA-004` | Chỉ duyệt một số lỗi |
| `npm run qa:approve -- --none` | Không sửa lỗi nào, đi thẳng tới nghiệm thu |
| `npm run qa:accept-risk -- QA-007 "lý do"` | Chủ dự án chấp nhận rủi ro một lỗi (agent không được tự làm) |
| `npm run qa:retry -- NN` | Mở lại phase bị kẹt sau khi bạn đã xem |
| `npm run qa:reset -- --yes` | Bắt đầu vòng mới, báo cáo cũ lưu vào `QA/archive/` |
| `npm run qa:status -- --check` | Kiểm tra toàn vẹn (chạy cả trong CI) |
| `npm run test:qa` | Test của chính bộ điều phối |

Giới hạn an toàn của `qa:auto`: tối đa 3 lần kiểm tra thất bại mỗi phase, `QA_MAX_RUNS` (mặc định 40) lần chạy agent, `QA_PHASE_TIMEOUT_MIN` (mặc định 90) phút mỗi phase.
Nhật ký từng phiên agent nằm ở `QA/.cache/logs/`.

## Visual regression sau khi sửa UI

- Chạy `npm run e2e:docker` để kiểm tra Chromium trong đúng Playwright image; test cố định dữ liệu IndexedDB, giờ Việt Nam và các trạng thái Drive mock.
- Khi test lỗi, mở `test-results/` hoặc chạy `npx playwright show-report` để xem actual/expected/diff. Không lấy ảnh trong `QA/screenshots/` làm baseline; thư mục đó chỉ dành cho ảnh tham khảo lưu thủ công.
- Không tạo baseline tự động. Chỉ sau khi chủ dự án duyệt thay đổi UI, chạy `npm run e2e:update:docker`; sau đó xem xét/commit các ảnh mới trong `e2e/__screenshots__/`.

## Trước lần chạy đầu

- Commit toàn bộ thay đổi hiện tại để xem được agent đã thêm gì (`git diff`).
- Chạy trên một nhánh riêng. Phase 12 sửa code thật; phase 01–11 chỉ được thêm báo cáo, test và cấu hình test.
- Đọc [00-KNOWN-LEADS.md](00-KNOWN-LEADS.md): các nghi vấn đã biết để các vai trò xác minh, gồm một bug đã tái hiện bằng test.

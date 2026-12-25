// Test của chính bộ điều phối QA (chạy: npm run test:qa). Dùng node:test, không cần cấu hình thêm.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  AGENT_PROMPT,
  DECISION_CRITERIA,
  EXIT,
  checkDeliverables,
  diffSnapshots,
  findSkipMarkers,
  globToRegExp,
  guardViolations,
  initialState,
  isOpenIssue,
  loadConfig,
  loadState,
  main,
  matchesAny,
  parseIssues,
  resolveNext,
  snapshotFiles,
} from "./qa.mjs";

const realRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfg = loadConfig(realRoot);
const phase = (id) => cfg.phases.find((p) => p.id === id);

const FILLER = "Nội dung kiểm tra có bằng chứng cụ thể. PASS cho mục đã chạy; NOT TESTED cho mục chưa chạy. ".repeat(12);
const TRACKER = (rows) =>
  `# Issue Tracker\n\n${FILLER}\n\n| ID | Severity | Status | Title | Repro test |\n|---|---|---|---|---|\n${rows.join("\n")}\n`;

function silence(fn) {
  const log = console.log;
  const err = console.error;
  const out = [];
  console.log = (...a) => out.push(a.join(" "));
  console.error = (...a) => out.push(a.join(" "));
  try {
    return { code: fn(), out: out.join("\n") };
  } finally {
    console.log = log;
    console.error = err;
  }
}

describe("glob và guard", () => {
  it("khớp ** theo thư mục và tên file", () => {
    assert.ok(globToRegExp("**/*.test.ts").test("a.test.ts"));
    assert.ok(globToRegExp("**/*.test.ts").test("src/lib/a.test.ts"));
    assert.ok(!globToRegExp("**/*.test.ts").test("src/lib/a.ts"));
    assert.ok(globToRegExp("QA/**").test("QA/x/y.md"));
    assert.ok(!globToRegExp("QA/**").test("QAX/y.md"));
    assert.ok(globToRegExp(".github/**").test(".github/workflows/ci.yml"));
    assert.ok(matchesAny("package.json", ["package.json"]));
  });

  it("Audit: cấm sửa business logic, cho phép test và báo cáo", () => {
    const bad = guardViolations(["src/lib/rrule.ts", "src/lib/rrule.test.ts", "QA/04-X.md", "src/data/backup.ts"], phase("03"), cfg);
    assert.deepEqual(bad, ["src/lib/rrule.ts", "src/data/backup.ts"]);
  });

  it("Audit: chỉ phase hạ tầng test mới được sửa package.json/vitest.config", () => {
    assert.deepEqual(guardViolations(["package.json"], phase("03"), cfg), ["package.json"]);
    assert.deepEqual(guardViolations(["package.json", "vitest.config.ts"], phase("09"), cfg), []);
  });

  it("mọi phase đều cấm sửa PROTOCOL, role, phases.json, script điều phối, kể cả Remediation", () => {
    const protectedFiles = ["QA/PROTOCOL.md", "QA/roles/01-qa-lead.md", "QA/phases.json", "scripts/qa.mjs", "scripts/qa-auto.mjs"];
    for (const p of cfg.phases) assert.deepEqual(guardViolations(protectedFiles, p, cfg), protectedFiles, `phase ${p.id}`);
  });

  it("Remediation: được sửa src", () => {
    assert.deepEqual(guardViolations(["src/lib/rrule.ts"], phase("12"), cfg), []);
  });

  it("diffSnapshots thấy thêm, sửa, xóa", () => {
    assert.deepEqual(diffSnapshots({ a: "1", b: "1", c: "1" }, { a: "1", b: "2", d: "1" }), ["b", "c", "d"]);
  });
});

describe("Issue Tracker", () => {
  it("đọc đúng cột, bỏ dòng phân cách, chuẩn hóa severity", () => {
    const md = TRACKER(["| QA-001 | **High** | Open | a | t |", "| QA-002 | critical | Fixed | b | t |", "| QA-003 | Medium | NeedsDecision | c | - |"]);
    const t = parseIssues(md);
    assert.equal(t.hasHeader, true);
    assert.deepEqual(t.issues.map((i) => [i.id, i.severity, i.status]), [
      ["QA-001", "High", "Open"],
      ["QA-002", "Critical", "Fixed"],
      ["QA-003", "Medium", "NeedsDecision"],
    ]);
  });

  it("thiếu cột bắt buộc thì không có header", () => {
    assert.equal(parseIssues("| ID | Title |\n|---|---|\n| QA-1 | x |").hasHeader, false);
    assert.equal(parseIssues("không có bảng").hasHeader, false);
  });

  it("Accepted-Risk chỉ đóng khi chủ dự án đã ghi chấp nhận trong STATE", () => {
    const issue = { id: "QA-009", severity: "High", status: "Accepted-Risk" };
    assert.equal(isOpenIssue(issue, { acceptedRisks: {} }), true);
    assert.equal(isOpenIssue(issue, { acceptedRisks: { "QA-009": { reason: "x" } } }), false);
    assert.equal(isOpenIssue({ ...issue, status: "Verified" }, { acceptedRisks: {} }), false);
  });
});

describe("kiểm tra deliverable", () => {
  let root;
  before(() => {
    root = mkdtempSync(path.join(os.tmpdir(), "qa-del-"));
    mkdirSync(path.join(root, "QA"), { recursive: true });
  });
  after(() => rmSync(root, { recursive: true, force: true }));
  const put = (rel, text) => writeFileSync(path.join(root, rel), text);
  const state = { acceptedRisks: {}, phases: {} };

  it("báo thiếu file, file quá ngắn, placeholder, thiếu trạng thái", () => {
    const p = phase("04");
    let errors = checkDeliverables(root, p, state);
    assert.equal(errors.length, 4);
    for (const d of p.deliverables) put(d.path, "ngắn");
    assert.ok(checkDeliverables(root, p, state).every((e) => /quá ngắn|trạng thái/.test(e)));
    for (const d of p.deliverables) put(d.path, `${FILLER} TBD`);
    errors = checkDeliverables(root, p, state);
    assert.ok(errors.some((e) => /placeholder/.test(e)));
    for (const d of p.deliverables) put(d.path, "x".repeat(900));
    assert.ok(checkDeliverables(root, p, state).some((e) => /PASS\/FAIL\/BLOCKED\/NOT TESTED/.test(e)));
    for (const d of p.deliverables) put(d.path, FILLER);
    assert.deepEqual(checkDeliverables(root, p, state), []);
  });

  it("VERDICT: đúng 1 dòng, hợp lệ, không ACCEPTED khi còn Critical mở", () => {
    const p = phase("10");
    for (const d of p.deliverables) put(d.path, FILLER);
    put("QA/04-ISSUE-TRACKER.md", TRACKER(["| QA-001 | Critical | Open | a | t |"]));
    put("QA/10-INDEPENDENT-REVIEW.md", `${FILLER}\nVERDICT: ACCEPTED\n`);
    assert.ok(checkDeliverables(root, p, state).some((e) => /không thể ACCEPTED/.test(e)));
    put("QA/10-INDEPENDENT-REVIEW.md", `${FILLER}\nVERDICT: REJECTED\n`);
    assert.deepEqual(checkDeliverables(root, p, state), []);
    put("QA/10-INDEPENDENT-REVIEW.md", `${FILLER}\nVERDICT: REJECTED\nVERDICT: ACCEPTED\n`);
    assert.ok(checkDeliverables(root, p, state).some((e) => /đúng 1 dòng/.test(e)));
    put("QA/10-INDEPENDENT-REVIEW.md", `${FILLER}\nVERDICT: TẠM ỔN\n`);
    assert.ok(checkDeliverables(root, p, state).some((e) => /phải là/.test(e)));
  });

  it("DECISION: RELEASE bị từ chối khi còn High mở, phase blocked, hoặc điều kiện chưa PASS", () => {
    const p = phase("13");
    const table = (v) => DECISION_CRITERIA.map((c) => `| ${c} | ${v} | bằng chứng |`).join("\n");
    put("QA/13-RELEASE-DECISION.md", `${FILLER}\n${table("PASS")}\nDECISION: RELEASE\n`);
    put("QA/04-ISSUE-TRACKER.md", TRACKER(["| QA-001 | High | Open | a | t |"]));
    assert.ok(checkDeliverables(root, p, state).some((e) => /Critical\/High mở/.test(e)));
    put("QA/04-ISSUE-TRACKER.md", TRACKER(["| QA-001 | High | Verified | a | t |"]));
    assert.deepEqual(checkDeliverables(root, p, state), []);
    const blocked = { acceptedRisks: {}, phases: { 7: { status: "blocked" } } };
    assert.ok(checkDeliverables(root, p, blocked).some((e) => /blocked\/stuck/.test(e)));
    put("QA/13-RELEASE-DECISION.md", `${FILLER}\n${table("PASS").replace("| Build | PASS", "| Build | NOT TESTED")}\nDECISION: RELEASE\n`);
    assert.ok(checkDeliverables(root, p, state).some((e) => /"Build" chưa PASS/.test(e)));
    put("QA/13-RELEASE-DECISION.md", `${FILLER}\n${table("NOT TESTED")}\nDECISION: NO RELEASE\n`);
    assert.deepEqual(checkDeliverables(root, p, state), []);
  });

  it("phát hiện test bị skip/todo", () => {
    mkdirSync(path.join(root, "src"), { recursive: true });
    put("src/a.test.ts", "it('ok', () => {});\n");
    assert.deepEqual(findSkipMarkers(root), []);
    put("src/b.test.ts", "it.skip('x', () => {});\n");
    put("src/c.test.ts", "describe.todo('y');\n");
    assert.deepEqual(findSkipMarkers(root), ["src/b.test.ts", "src/c.test.ts"]);
  });
});

describe("thứ tự phase", () => {
  it("đi tuần tự, dừng ở cổng duyệt, bỏ qua khi không duyệt lỗi nào, báo kẹt", () => {
    const s = initialState(cfg);
    assert.equal(resolveNext(cfg, s).phase.id, "01");
    for (const p of cfg.phases.slice(0, 11)) s.phases[p.id].status = "done";
    assert.equal(resolveNext(cfg, s).kind, "gate");
    s.approvals = { ids: [] };
    assert.equal(resolveNext(cfg, s).kind, "skip");
    s.approvals = { ids: ["QA-001"] };
    assert.equal(resolveNext(cfg, s).phase.id, "12");
    s.phases["12"].status = "stuck";
    assert.equal(resolveNext(cfg, s).kind, "stuck");
    s.phases["12"].status = "blocked";
    assert.equal(resolveNext(cfg, s).phase.id, "13");
    s.phases["13"].status = "done";
    assert.equal(resolveNext(cfg, s).kind, "done");
  });
});

describe("vòng chạy đầu-cuối trong thư mục tạm (không chạy tsc/vitest)", () => {
  let root;
  before(() => {
    process.env.QA_SKIP_COMMANDS = "1";
    root = mkdtempSync(path.join(os.tmpdir(), "qa-e2e-"));
    mkdirSync(path.join(root, "QA/roles"), { recursive: true });
    mkdirSync(path.join(root, "src"), { recursive: true });
    cpSync(path.join(realRoot, "QA/phases.json"), path.join(root, "QA/phases.json"));
    writeFileSync(path.join(root, "src/logic.ts"), "export const a = 1;\n");
  });
  after(() => {
    delete process.env.QA_SKIP_COMMANDS;
    rmSync(root, { recursive: true, force: true });
  });

  const run = (...argv) => silence(() => main(argv, root));
  const write = (rel, text) => writeFileSync(path.join(root, rel), text);
  const table = DECISION_CRITERIA.map((c) => `| ${c} | PASS | bằng chứng |`).join("\n");
  const doPhase = (id, tracker = TRACKER([])) => {
    const p = phase(id);
    for (const d of p.deliverables) write(d.path, FILLER);
    if (id === "01") write("QA/04-ISSUE-TRACKER.md", tracker);
    if (id === "10") write("QA/10-INDEPENDENT-REVIEW.md", `${FILLER}\nVERDICT: ACCEPTED WITH RISKS\n`);
    if (id === "11") write("QA/04-ISSUE-TRACKER.md", tracker);
  };
  const HIGH = TRACKER(["| QA-001 | High | Open | Lặp hằng ngày mất sau 730 lần | src/lib/x.test.ts |"]);

  it("complete bị từ chối nếu chưa chạy next", () => {
    assert.equal(run("complete", "01").code, EXIT.FAIL);
  });

  it("phase 01: next → thiếu deliverable → hoàn thành", () => {
    const n = run("next");
    assert.equal(n.code, EXIT.OK);
    assert.match(n.out, /PHASE 01/);
    assert.equal(run("complete", "01").code, EXIT.FAIL);
    doPhase("01");
    assert.equal(run("complete", "01").code, EXIT.OK);
  });

  it("phase 02: sửa business logic bị chặn, hoàn nguyên thì qua", () => {
    assert.match(run("next").out, /PHASE 02/);
    doPhase("02");
    write("src/logic.ts", "export const a = 2; // agent sửa trộm\n");
    const r = run("complete", "02");
    assert.equal(r.code, EXIT.FAIL);
    assert.match(r.out, /src\/logic\.ts/);
    write("src/logic.ts", "export const a = 1;\n");
    assert.equal(run("complete", "02").code, EXIT.OK);
  });

  it("3 lần kiểm tra thất bại thì phase bị kẹt và next báo mã 4", () => {
    assert.match(run("next").out, /PHASE 03/);
    for (let i = 0; i < 3; i += 1) assert.equal(run("complete", "03").code, EXIT.FAIL);
    assert.equal(loadState(root, cfg).phases["03"].status, "stuck");
    assert.equal(run("next").code, EXIT.STUCK);
    assert.equal(run("retry", "03").code, EXIT.OK);
    assert.equal(run("next").code, EXIT.OK);
    doPhase("03");
    assert.equal(run("complete", "03").code, EXIT.OK);
  });

  it("block cần lý do và deliverable ghi BLOCKED; dependents vẫn chạy tiếp", () => {
    run("next");
    assert.equal(run("block", "04", "ngắn").code, EXIT.FAIL);
    assert.equal(run("block", "04", "Không có IndexedDB giả lập trong môi trường này, đã thử fake-indexeddb").code, EXIT.FAIL);
    doPhase("04");
    assert.equal(run("block", "04", "Không có IndexedDB giả lập trong môi trường này, đã thử fake-indexeddb").code, EXIT.OK);
    assert.match(run("next").out, /PHASE 05/);
  });

  it("đi tiếp tới phase 11 rồi dừng ở cổng duyệt", () => {
    for (const id of ["05", "06", "07", "08", "09", "10", "11"]) {
      assert.match(run("next").out, new RegExp(`PHASE ${id}`));
      doPhase(id, id === "11" ? HIGH : undefined);
      assert.equal(run("complete", id).code, EXIT.OK, `phase ${id}`);
    }
    assert.equal(run("next").code, EXIT.GATE);
    assert.equal(run("approve", "--ids", "QA-999").code, EXIT.FAIL);
  });

  it("duyệt lỗi → phase 12 đòi Fixed + log → phase 13 → RELEASE bị chặn vì phase 04 blocked", () => {
    assert.equal(run("approve", "--all-critical-high").code, EXIT.OK);
    assert.deepEqual(loadState(root, cfg).approvals.ids, ["QA-001"]);
    assert.match(run("next").out, /PHASE 12/);
    write("QA/12-REMEDIATION-LOG.md", FILLER);
    assert.match(run("complete", "12").out, /QA-001 chưa Fixed/);
    write("src/logic.ts", "export const a = 3; // sửa lỗi đã duyệt, được phép ở Remediation\n");
    write("QA/04-ISSUE-TRACKER.md", TRACKER(["| QA-001 | High | Fixed | Lặp hằng ngày | src/lib/x.test.ts |"]));
    write("QA/12-REMEDIATION-LOG.md", `${FILLER}\nQA-001: đã sửa, test đạt.`);
    assert.equal(run("complete", "12").code, EXIT.OK);

    assert.match(run("next").out, /PHASE 13/);
    write("QA/13-RELEASE-DECISION.md", `${FILLER}\n${table}\nDECISION: RELEASE\n`);
    assert.match(run("complete", "13").out, /phase blocked\/stuck: 04/);
    write("QA/13-RELEASE-DECISION.md", `${FILLER}\n${table}\nDECISION: NO RELEASE\n`);
    assert.equal(run("complete", "13").code, EXIT.OK);
    assert.equal(run("next").code, EXIT.DONE);
  });

  it("status --check bắt trường hợp phase đã done nhưng deliverable bị xóa", () => {
    assert.equal(run("status", "--check").code, EXIT.OK);
    rmSync(path.join(root, "QA/02-OPEN-DECISIONS.md"));
    const r = run("status", "--check");
    assert.equal(r.code, EXIT.FAIL);
    assert.match(r.out, /Phase 02: Thiếu deliverable/);
  });

  it("snapshotFiles bỏ qua QA/.cache và node_modules", () => {
    mkdirSync(path.join(root, "node_modules/x"), { recursive: true });
    write("node_modules/x/i.js", "1");
    const snap = snapshotFiles(root);
    assert.ok("src/logic.ts" in snap);
    assert.ok(!Object.keys(snap).some((k) => k.startsWith("node_modules") || k.startsWith("QA/.cache") || k === "QA/STATE.json"));
  });
});

describe("kịch bản --none", () => {
  it("Phase 12 bị bỏ qua và vòng đi thẳng tới phase 13", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "qa-none-"));
    process.env.QA_SKIP_COMMANDS = "1";
    try {
      mkdirSync(path.join(root, "QA"), { recursive: true });
      cpSync(path.join(realRoot, "QA/phases.json"), path.join(root, "QA/phases.json"));
      const state = initialState(cfg);
      for (const p of cfg.phases.slice(0, 11)) state.phases[p.id].status = "done";
      writeFileSync(path.join(root, "QA/STATE.json"), JSON.stringify(state));
      writeFileSync(path.join(root, "QA/04-ISSUE-TRACKER.md"), TRACKER(["| QA-001 | Low | Open | a | - |"]));
      assert.equal(silence(() => main(["approve", "--none"], root)).code, EXIT.OK);
      assert.match(silence(() => main(["next"], root)).out, /PHASE 13/);
      assert.equal(JSON.parse(readFileSync(path.join(root, "QA/STATE.json"), "utf8")).phases["12"].status, "skipped");
    } finally {
      delete process.env.QA_SKIP_COMMANDS;
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("prompt gửi cho agent", () => {
  it("an toàn khi đi qua shell (không backtick, $, dấu nháy kép, backslash) và trỏ đúng lệnh", () => {
    assert.match(AGENT_PROMPT, /^[^`$"\\]+$/);
    assert.ok(AGENT_PROMPT.includes("QA/PROTOCOL.md") && AGENT_PROMPT.includes("qa:next") && AGENT_PROMPT.includes("qa:complete"));
  });
});

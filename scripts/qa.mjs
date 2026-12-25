#!/usr/bin/env node
// Điều phối vòng SQA/QC của LichViet (13 phase, định nghĩa ở QA/phases.json, tiến độ ở QA/STATE.json).
// Mục đích: agent (Codex, Claude Code...) tự biết phase kế tiếp mà không cần người dùng dán prompt,
// và không thể tự tuyên bố "xong" khi deliverable/test/guard chưa đạt. Xem QA/PROTOCOL.md.
//
// Lệnh: status [--check] | next [--json] | complete <id> | block <id> "lý do" | retry <id>
//       approve (--all-critical-high | --ids QA-001 ... | --none) | accept-risk <QA-ID> "lý do" | reset --yes
// Mã thoát của `next`: 0 = có phase cần làm, 2 = đã xong toàn bộ, 3 = chờ chủ dự án, 4 = phase bị kẹt.

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EXIT = { OK: 0, FAIL: 1, DONE: 2, GATE: 3, STUCK: 4 };
export const MAX_FAILED_CHECKS = 3;
const DEFAULT_MIN_BYTES = 600;
const SNAPSHOT_SKIP_DIRS = new Set(["node_modules", "dist", ".git", "test-results", "playwright-report", "coverage", "_pack"]);
const PLACEHOLDER = /\bTBD\b|lorem ipsum|<điền[^>]*>|\[điền[^\]]*\]|\(chưa viết\)/i;
const VOCAB = /\b(PASS|FAIL|BLOCKED|NOT TESTED)\b/;
const CLOSED = new Set(["fixed", "verified", "rejected", "duplicate"]);
export const DECISION_CRITERIA = [
  "Critical defects",
  "High defects",
  "Functional",
  "Data Integrity",
  "Security",
  "Regression",
  "Build",
  "Documentation",
  "Review",
];

// Prompt cho agent chạy qua shell nên tuyệt đối không có ký tự shell đặc biệt (backtick, $, ", \\); có test giữ điều này.
export const AGENT_PROMPT =
  "Làm đúng QA/PROTOCOL.md. Chạy npm run qa:next để biết phase của bạn, đọc file vai trò được chỉ định, " +
  "thực hiện đầy đủ, rồi chạy npm run qa:complete -- <id>. Chỉ làm MỘT phase này rồi dừng. " +
  "Không có người trả lời: ghi câu hỏi vào QA/02-OPEN-DECISIONS.md và tiếp tục.";

const toPosix = (p) => p.split(path.sep).join("/");

// ---------- cấu hình và trạng thái ----------

export function loadConfig(root) {
  return JSON.parse(readFileSync(path.join(root, "QA/phases.json"), "utf8"));
}

export function initialState(cfg) {
  return {
    version: 1,
    cycle: 1,
    approvals: null,
    acceptedRisks: {},
    phases: Object.fromEntries(
      cfg.phases.map((p) => [p.id, { status: "pending", failedChecks: 0, startedAt: null, completedAt: null, note: null }]),
    ),
  };
}

export function loadState(root, cfg) {
  const file = path.join(root, "QA/STATE.json");
  if (!existsSync(file)) return initialState(cfg);
  const state = JSON.parse(readFileSync(file, "utf8"));
  for (const p of cfg.phases) state.phases[p.id] ??= initialState(cfg).phases[p.id];
  state.acceptedRisks ??= {};
  return state;
}

export function saveState(root, state) {
  writeFileSync(path.join(root, "QA/STATE.json"), JSON.stringify(state, null, 2) + "\n");
}

// ---------- glob, snapshot, guard ----------

export function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        if (glob[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

export const matchesAny = (rel, globs) => globs.some((g) => globToRegExp(g).test(rel));

export function snapshotFiles(root) {
  const out = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      const rel = toPosix(path.relative(root, abs));
      if (entry.isDirectory()) {
        if (SNAPSHOT_SKIP_DIRS.has(entry.name) || rel === "QA/.cache") continue;
        walk(abs);
      } else if (entry.isFile()) {
        if (entry.name.endsWith(".tsbuildinfo") || rel === "QA/STATE.json") continue;
        out[rel] = createHash("sha1").update(readFileSync(abs)).digest("hex");
      }
    }
  };
  walk(root);
  return out;
}

export function diffSnapshots(before, after) {
  const changed = new Set();
  for (const k of Object.keys(after)) if (before[k] !== after[k]) changed.add(k);
  for (const k of Object.keys(before)) if (!(k in after)) changed.add(k);
  return [...changed].sort();
}

export function guardViolations(changed, phase, cfg) {
  const allowed = cfg.allowSets[phase.allow] ?? [];
  return changed.filter((rel) => matchesAny(rel, cfg.alwaysForbidden) || !matchesAny(rel, allowed));
}

// ---------- Issue Tracker ----------

const normStatus = (s) => s.toLowerCase().replace(/[\s_-]/g, "");

export function parseIssues(markdown) {
  const rows = markdown.split("\n").filter((l) => l.trim().startsWith("|"));
  const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  let cols = null;
  const issues = [];
  for (const line of rows) {
    const c = cells(line);
    if (c.every((x) => /^:?-{2,}:?$/.test(x))) continue;
    if (!cols) {
      const lower = c.map((x) => x.toLowerCase());
      const idx = (names) => lower.findIndex((x) => names.includes(x));
      const id = idx(["id"]);
      const severity = idx(["severity", "mức độ"]);
      const status = idx(["status", "trạng thái"]);
      if (id >= 0 && severity >= 0 && status >= 0) cols = { id, severity, status, header: c };
      continue;
    }
    const id = c[cols.id];
    if (!id) continue;
    const sev = /critical|high|medium|low|info/i.exec(c[cols.severity] ?? "");
    issues.push({
      id,
      severity: sev ? sev[0][0].toUpperCase() + sev[0].slice(1).toLowerCase() : "Unknown",
      status: c[cols.status] ?? "",
    });
  }
  return { hasHeader: cols !== null, issues };
}

export function isOpenIssue(issue, state) {
  const s = normStatus(issue.status);
  if (CLOSED.has(s)) return false;
  if (s === "acceptedrisk") return !state.acceptedRisks?.[issue.id];
  return true;
}

function readTracker(root) {
  const file = path.join(root, "QA/04-ISSUE-TRACKER.md");
  return existsSync(file) ? parseIssues(readFileSync(file, "utf8")) : { hasHeader: false, issues: [] };
}

// ---------- kiểm tra deliverable ----------

export function checkDeliverables(root, phase, state) {
  const errors = [];
  for (const d of phase.deliverables) {
    const file = path.join(root, d.path);
    if (!existsSync(file)) {
      errors.push(`Thiếu deliverable: ${d.path}`);
      continue;
    }
    const text = readFileSync(file, "utf8");
    const min = d.minBytes ?? DEFAULT_MIN_BYTES;
    if (Buffer.byteLength(text) < min) errors.push(`${d.path}: quá ngắn (< ${min} byte), chưa đủ nội dung.`);
    if (PLACEHOLDER.test(text)) errors.push(`${d.path}: còn placeholder (TBD / <điền ...> / lorem ipsum).`);
    if (d.vocab && !VOCAB.test(text)) errors.push(`${d.path}: không có trạng thái PASS/FAIL/BLOCKED/NOT TESTED nào.`);
    if (d.trackerHeader || d.trackerNotEmpty) {
      const t = parseIssues(text);
      if (!t.hasHeader) errors.push(`${d.path}: thiếu bảng có cột ID | Severity | Status (PROTOCOL §6).`);
      else if (d.trackerNotEmpty && t.issues.length === 0) errors.push(`${d.path}: bảng không có dòng lỗi nào.`);
    }
    if (d.verdict) errors.push(...checkVerdict(text, d.path, readTracker(root), state));
    if (d.decision) errors.push(...checkDecision(text, d.path, readTracker(root), state));
  }
  return errors;
}

function checkVerdict(text, file, tracker, state) {
  const lines = text.split("\n").filter((l) => /^VERDICT:/.test(l.trim()));
  if (lines.length !== 1) return [`${file}: cần đúng 1 dòng "VERDICT: ..." (tìm thấy ${lines.length}).`];
  const m = /^VERDICT:\s*(ACCEPTED WITH RISKS|ACCEPTED|REJECTED|BLOCKED)\s*$/.exec(lines[0].trim());
  if (!m) return [`${file}: VERDICT phải là ACCEPTED, ACCEPTED WITH RISKS, REJECTED hoặc BLOCKED.`];
  const openCritical = tracker.issues.filter((i) => i.severity === "Critical" && isOpenIssue(i, state));
  if (m[1] === "ACCEPTED" && openCritical.length > 0) {
    return [`${file}: không thể ACCEPTED khi còn lỗi Critical mở: ${openCritical.map((i) => i.id).join(", ")}.`];
  }
  return [];
}

function checkDecision(text, file, tracker, state) {
  const errors = [];
  const lines = text.split("\n").filter((l) => /^DECISION:/.test(l.trim()));
  if (lines.length !== 1) return [`${file}: cần đúng 1 dòng "DECISION: RELEASE" hoặc "DECISION: NO RELEASE" (tìm thấy ${lines.length}).`];
  const m = /^DECISION:\s*(RELEASE|NO RELEASE)\s*$/.exec(lines[0].trim());
  if (!m) return [`${file}: DECISION phải là RELEASE hoặc NO RELEASE.`];
  for (const name of DECISION_CRITERIA) {
    if (!text.includes(name)) errors.push(`${file}: thiếu điều kiện "${name}" trong bảng nghiệm thu.`);
  }
  if (m[1] === "RELEASE") {
    const open = tracker.issues.filter((i) => ["Critical", "High"].includes(i.severity) && isOpenIssue(i, state));
    if (open.length) errors.push(`${file}: không thể RELEASE khi còn lỗi Critical/High mở: ${open.map((i) => i.id).join(", ")}.`);
    const bad = Object.entries(state.phases).filter(([, p]) => p.status === "blocked" || p.status === "stuck");
    if (bad.length) errors.push(`${file}: không thể RELEASE khi còn phase blocked/stuck: ${bad.map(([id]) => id).join(", ")}.`);
    for (const name of DECISION_CRITERIA) {
      const row = text.split("\n").find((l) => l.includes(name) && /\b(PASS|FAIL|BLOCKED|NOT TESTED)\b/.test(l));
      if (!row) errors.push(`${file}: dòng "${name}" chưa có kết quả PASS/FAIL/BLOCKED/NOT TESTED.`);
      else if (!/\bPASS\b/.test(row) || /\b(FAIL|BLOCKED|NOT TESTED)\b/.test(row)) {
        errors.push(`${file}: không thể RELEASE khi "${name}" chưa PASS.`);
      }
    }
  }
  return errors;
}

export function findSkipMarkers(root) {
  const hits = [];
  const re = /\b(it|test|describe)\.(skip|todo)\b|\b(xit|xdescribe|xtest)\(/;
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!SNAPSHOT_SKIP_DIRS.has(e.name)) walk(abs);
      } else if (/\.(test|spec)\.(ts|tsx|mjs|js)$/.test(e.name) && re.test(readFileSync(abs, "utf8"))) {
        hits.push(toPosix(path.relative(root, abs)));
      }
    }
  };
  for (const dir of ["src", "tests"]) walk(path.join(root, dir));
  return hits;
}

export function runCommands(root, phase) {
  if (process.env.QA_SKIP_COMMANDS === "1") return [];
  const errors = [];
  for (const c of phase.commands ?? []) {
    const label = `${c.env?.TZ ? `TZ=${c.env.TZ} ` : ""}${c.cmd}`;
    const r = spawnSync(c.cmd, {
      cwd: root,
      shell: true,
      encoding: "utf8",
      env: { ...process.env, ...(c.env ?? {}), CI: "1" },
      timeout: 15 * 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    if (r.status !== 0) {
      const tail = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.trim().split("\n").slice(-15).join("\n");
      errors.push(`Lệnh thất bại (${r.status ?? r.signal}): ${label}\n${tail}`);
    }
  }
  return errors;
}

// ---------- điều phối ----------

export function resolveNext(cfg, state) {
  for (const phase of cfg.phases) {
    const st = state.phases[phase.id];
    if (["done", "blocked", "skipped"].includes(st.status)) continue;
    if (st.status === "stuck") return { kind: "stuck", phase };
    if (phase.gate === "approvals") {
      const a = state.approvals;
      if (!a) return { kind: "gate", phase };
      if (a.ids.length === 0) return { kind: "skip", phase };
    }
    return { kind: "phase", phase };
  }
  return { kind: "done" };
}

function phaseBrief(phase, cfg, resumed) {
  const allow = cfg.allowSets[phase.allow];
  return [
    `PHASE ${phase.id}: ${phase.title}${resumed ? " (tiếp tục phase đang dở)" : ""}`,
    `Chế độ: ${phase.mode.toUpperCase()}${phase.mode === "audit" ? " — không sửa business logic" : " — chỉ sửa lỗi đã được duyệt"}`,
    `Đọc trước: QA/PROTOCOL.md, ${phase.role}`,
    `Deliverable:\n${phase.deliverables.map((d) => `  - ${d.path}`).join("\n")}`,
    `Được ghi vào: ${allow.join(", ")}`,
    `Khi xong: npm run qa:complete -- ${phase.id}`,
  ].join("\n");
}

const snapshotPath = (root, id) => path.join(root, "QA/.cache", `snapshot-${id}.json`);

function cmdNext(root, cfg, state, asJson) {
  let r = resolveNext(cfg, state);
  while (r.kind === "skip") {
    state.phases[r.phase.id] = { ...state.phases[r.phase.id], status: "skipped", completedAt: now(), note: "Chủ dự án không duyệt lỗi nào để sửa." };
    saveState(root, state);
    console.log(`Phase ${r.phase.id} bỏ qua: không có lỗi nào được duyệt.`);
    r = resolveNext(cfg, state);
  }
  if (r.kind === "done") {
    console.log("Toàn bộ 13 phase đã kết thúc. Xem QA/13-RELEASE-DECISION.md.");
    return EXIT.DONE;
  }
  if (r.kind === "stuck") {
    console.log(`Phase ${r.phase.id} bị kẹt sau ${MAX_FAILED_CHECKS} lần kiểm tra thất bại. Cần chủ dự án xem xét, sau đó chạy: npm run qa:retry -- ${r.phase.id}`);
    return EXIT.STUCK;
  }
  if (r.kind === "gate") {
    console.log(
      [
        `CHỜ CHỦ DỰ ÁN: Phase ${r.phase.id} (${r.phase.title}) cần duyệt danh sách lỗi sẽ được sửa.`,
        "Đọc QA/05-FINAL-QUALITY-REPORT.md và QA/04-ISSUE-TRACKER.md, rồi chọn một:",
        "  npm run qa:approve -- --all-critical-high",
        "  npm run qa:approve -- --ids QA-001 QA-004",
        "  npm run qa:approve -- --none      (bỏ qua sửa lỗi, đi thẳng tới nghiệm thu)",
        "Sau đó chạy lại: npm run qa:auto",
      ].join("\n"),
    );
    return EXIT.GATE;
  }
  const { phase } = r;
  const st = state.phases[phase.id];
  const resumed = st.status === "in_progress" && existsSync(snapshotPath(root, phase.id));
  if (!resumed) {
    mkdirSync(path.join(root, "QA/.cache"), { recursive: true });
    writeFileSync(snapshotPath(root, phase.id), JSON.stringify(snapshotFiles(root)));
    st.status = "in_progress";
    st.startedAt = now();
    saveState(root, state);
  }
  if (asJson) console.log(JSON.stringify({ phase: phase.id, title: phase.title, role: phase.role, mode: phase.mode, deliverables: phase.deliverables.map((d) => d.path) }));
  else console.log(phaseBrief(phase, cfg, resumed));
  return EXIT.OK;
}

function cmdComplete(root, cfg, state, id) {
  const phase = cfg.phases.find((p) => p.id === id);
  if (!phase) return fail(`Không có phase "${id}".`);
  const st = state.phases[id];
  if (["done", "skipped"].includes(st.status)) {
    console.log(`Phase ${id} đã ${st.status}.`);
    return EXIT.OK;
  }
  if (st.status !== "in_progress") return fail(`Phase ${id} chưa bắt đầu (status=${st.status}). Chạy "npm run qa:next" trước.`);
  const errors = [];
  const snap = snapshotPath(root, id);
  if (!existsSync(snap)) errors.push("Không có snapshot đầu phase. Chạy lại phase bằng 'npm run qa:next'.");
  else {
    const changed = diffSnapshots(JSON.parse(readFileSync(snap, "utf8")), snapshotFiles(root));
    const bad = guardViolations(changed, phase, cfg);
    if (bad.length) {
      errors.push(
        `Sửa file ngoài phạm vi cho phép của phase ${id} (${phase.mode}):\n${bad.map((f) => `  - ${f}`).join("\n")}\n` +
          "  Hoàn nguyên các file này (hoặc ghi thành đề xuất trong báo cáo) rồi chạy lại.",
      );
    }
  }
  errors.push(...checkDeliverables(root, phase, state));
  if (phase.noSkips) {
    const hits = findSkipMarkers(root);
    if (hits.length) errors.push(`Có test bị skip/todo (cấm): ${hits.join(", ")}`);
  }
  if (phase.gate === "approvals") errors.push(...checkRemediation(root, state));
  if (errors.length === 0) errors.push(...runCommands(root, phase));

  if (errors.length) {
    st.failedChecks += 1;
    if (st.failedChecks >= MAX_FAILED_CHECKS) st.status = "stuck";
    saveState(root, state);
    console.error(`Phase ${id} CHƯA ĐẠT (lần ${st.failedChecks}/${MAX_FAILED_CHECKS}):\n- ${errors.join("\n- ")}`);
    if (st.status === "stuck") console.error("\nPhase bị khóa chờ chủ dự án (npm run qa:retry -- " + id + ").");
    return EXIT.FAIL;
  }
  st.status = "done";
  st.completedAt = now();
  saveState(root, state);
  console.log(`Phase ${id} ĐẠT. Chạy "npm run qa:next" để lấy phase kế tiếp.`);
  return EXIT.OK;
}

function checkRemediation(root, state) {
  const errors = [];
  const tracker = readTracker(root);
  const log = existsSync(path.join(root, "QA/12-REMEDIATION-LOG.md")) ? readFileSync(path.join(root, "QA/12-REMEDIATION-LOG.md"), "utf8") : "";
  for (const id of state.approvals?.ids ?? []) {
    const issue = tracker.issues.find((i) => i.id === id);
    const s = issue ? normStatus(issue.status) : "";
    if (!issue) errors.push(`Lỗi đã duyệt ${id} không còn trong Issue Tracker.`);
    else if (s !== "fixed" && s !== "verified") errors.push(`Lỗi đã duyệt ${id} chưa Fixed (status hiện tại: ${issue.status || "trống"}). Nếu không sửa được, cần chủ dự án rút khỏi danh sách duyệt.`);
    if (!log.includes(id)) errors.push(`QA/12-REMEDIATION-LOG.md không nhắc tới ${id}.`);
  }
  return errors;
}

function cmdBlock(root, cfg, state, id, reason) {
  const phase = cfg.phases.find((p) => p.id === id);
  if (!phase) return fail(`Không có phase "${id}".`);
  const st = state.phases[id];
  if (st.status !== "in_progress") return fail(`Chỉ khóa được phase đang chạy (status=${st.status}).`);
  if (!reason || reason.length < 15) return fail("Cần lý do cụ thể (>= 15 ký tự): thiếu công cụ/môi trường gì, đã thử gì.");
  const missing = phase.deliverables.filter((d) => !existsSync(path.join(root, d.path)));
  if (missing.length) return fail(`Phải tạo deliverable ghi rõ BLOCKED trước: ${missing.map((d) => d.path).join(", ")}`);
  st.status = "blocked";
  st.note = reason;
  st.completedAt = now();
  saveState(root, state);
  console.log(`Phase ${id} đánh dấu BLOCKED. Vòng tiếp tục; quyết định cuối sẽ không được RELEASE khi còn phase blocked.`);
  return EXIT.OK;
}

function cmdApprove(root, cfg, state, args) {
  if (!["done", "blocked"].includes(state.phases["11"].status)) return fail("Chưa xong Phase 11 (tổng hợp). Chạy 'npm run qa:auto' tới Phase 11 trước.");
  const open = readTracker(root).issues.filter((i) => isOpenIssue(i, state) && normStatus(i.status) !== "needsdecision");
  let ids;
  let mode;
  if (args[0] === "--none") {
    ids = [];
    mode = "none";
  } else if (args[0] === "--all-critical-high") {
    ids = open.filter((i) => ["Critical", "High"].includes(i.severity)).map((i) => i.id);
    mode = "all-critical-high";
  } else if (args[0] === "--ids" && args.length > 1) {
    ids = args.slice(1);
    mode = "ids";
    const known = new Set(readTracker(root).issues.map((i) => i.id));
    const unknown = ids.filter((i) => !known.has(i));
    if (unknown.length) return fail(`ID không có trong Issue Tracker: ${unknown.join(", ")}`);
  } else return fail("Dùng: approve --all-critical-high | --ids QA-001 QA-002 | --none");
  state.approvals = { at: now(), mode, ids };
  saveState(root, state);
  console.log(ids.length ? `Đã duyệt sửa ${ids.length} lỗi: ${ids.join(", ")}\nChạy tiếp: npm run qa:auto` : "Không có lỗi nào được duyệt; Phase 12 sẽ bị bỏ qua.\nChạy tiếp: npm run qa:auto");
  return EXIT.OK;
}

function cmdAcceptRisk(root, state, id, reason) {
  const issue = readTracker(root).issues.find((i) => i.id === id);
  if (!issue) return fail(`ID không có trong Issue Tracker: ${id}`);
  if (!reason || reason.length < 15) return fail("Cần lý do chấp nhận rủi ro (>= 15 ký tự).");
  state.acceptedRisks[id] = { at: now(), reason };
  saveState(root, state);
  console.log(`Đã ghi chủ dự án chấp nhận rủi ro ${id}. Hãy đặt Status = Accepted-Risk trong tracker.`);
  return EXIT.OK;
}

function cmdStatus(root, cfg, state, check) {
  const icon = { pending: "·", in_progress: "▶", done: "✔", blocked: "■", stuck: "✖", skipped: "–" };
  for (const p of cfg.phases) {
    const st = state.phases[p.id];
    console.log(`${icon[st.status] ?? "?"} ${p.id}  ${st.status.padEnd(11)} ${p.title}${st.failedChecks ? `  (kiểm tra lỗi ${st.failedChecks}/${MAX_FAILED_CHECKS})` : ""}${st.note ? `  [${st.note}]` : ""}`);
  }
  const t = readTracker(root);
  if (t.issues.length) {
    const open = t.issues.filter((i) => isOpenIssue(i, state));
    const by = (sev) => open.filter((i) => i.severity === sev).length;
    console.log(`\nIssue Tracker: ${t.issues.length} dòng, đang mở: Critical ${by("Critical")}, High ${by("High")}, Medium ${by("Medium")}, Low ${by("Low")}`);
  }
  if (state.approvals) console.log(`Đã duyệt sửa (${state.approvals.mode}): ${state.approvals.ids.join(", ") || "không có"}`);
  const next = resolveNext(cfg, state);
  console.log(`\nKế tiếp: ${next.kind === "done" ? "hết" : next.kind === "gate" ? `chờ duyệt (npm run qa:approve) trước Phase ${next.phase.id}` : next.kind === "stuck" ? `Phase ${next.phase.id} bị kẹt` : `Phase ${next.phase.id} — npm run qa:auto`}`);
  if (!check) return EXIT.OK;
  const errors = [];
  for (const p of cfg.phases) {
    if (state.phases[p.id].status === "done") for (const e of checkDeliverables(root, p, state)) errors.push(`Phase ${p.id}: ${e}`);
  }
  if (errors.length) {
    console.error(`\nKIỂM TRA TOÀN VẸN THẤT BẠI (phase đã "done" nhưng deliverable không còn hợp lệ):\n- ${errors.join("\n- ")}`);
    return EXIT.FAIL;
  }
  console.log("\nKiểm tra toàn vẹn: các phase đã done vẫn còn deliverable hợp lệ.");
  return EXIT.OK;
}

function cmdReset(root, cfg, yes) {
  if (!yes) return fail("Thao tác này lưu báo cáo cũ vào QA/archive/ và đặt lại tiến độ. Chạy lại với --yes.");
  const dir = path.join(root, "QA/archive", new Date().toISOString().replace(/[:.]/g, "-"));
  mkdirSync(dir, { recursive: true });
  const seen = new Set();
  for (const p of cfg.phases) {
    for (const d of p.deliverables) {
      if (seen.has(d.path) || !existsSync(path.join(root, d.path))) continue;
      seen.add(d.path);
      renameSync(path.join(root, d.path), path.join(dir, path.basename(d.path)));
    }
  }
  if (existsSync(path.join(root, "QA/STATE.json"))) renameSync(path.join(root, "QA/STATE.json"), path.join(dir, "STATE.json"));
  saveState(root, initialState(cfg));
  console.log(`Đã lưu báo cáo cũ vào ${path.relative(root, dir)} và đặt lại tiến độ.`);
  return EXIT.OK;
}

const now = () => new Date().toISOString();
function fail(message) {
  console.error(message);
  return EXIT.FAIL;
}

export function main(argv, root) {
  const cfg = loadConfig(root);
  const state = loadState(root, cfg);
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "status":
      return cmdStatus(root, cfg, state, rest.includes("--check"));
    case "next":
      return cmdNext(root, cfg, state, rest.includes("--json"));
    case "complete":
      return cmdComplete(root, cfg, state, rest[0]);
    case "block":
      return cmdBlock(root, cfg, state, rest[0], rest.slice(1).join(" "));
    case "retry": {
      const st = state.phases[rest[0]];
      if (!st) return fail(`Không có phase "${rest[0]}".`);
      st.status = "in_progress";
      st.failedChecks = 0;
      saveState(root, state);
      console.log(`Phase ${rest[0]} mở lại.`);
      return EXIT.OK;
    }
    case "approve":
      return cmdApprove(root, cfg, state, rest);
    case "accept-risk":
      return cmdAcceptRisk(root, state, rest[0], rest.slice(1).join(" "));
    case "reset":
      return cmdReset(root, cfg, rest.includes("--yes"));
    default:
      console.error("Lệnh: status [--check] | next [--json] | complete <id> | block <id> <lý do> | retry <id> | approve ... | accept-risk <ID> <lý do> | reset --yes");
      return EXIT.FAIL;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.env.QA_ROOT ? path.resolve(process.env.QA_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  process.exit(main(process.argv.slice(2), root));
}

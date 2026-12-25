#!/usr/bin/env node
// Driver chạy tự động vòng SQA/QC: mỗi phase = một phiên agent MỚI (ngữ cảnh sạch, không tự chấm bài mình).
// Tiến độ nằm hoàn toàn trong QA/STATE.json nên có thể dừng/chạy lại bất cứ lúc nào.
//
//   npm run qa:auto                      # dùng agent mặc định (Codex)
//   QA_AGENT_CMD='codex exec --full-auto' npm run qa:auto
//   QA_AGENT_CMD='claude -p --permission-mode acceptEdits' npm run qa:auto
//
// Cờ dòng lệnh của từng agent đổi theo phiên bản; chỉnh QA_AGENT_CMD cho khớp máy bạn.
// Lệnh agent nhận prompt làm đối số cuối cùng.

import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AGENT_PROMPT as PROMPT, EXIT, MAX_FAILED_CHECKS, loadConfig, loadState } from "./qa.mjs";

const root = process.env.QA_ROOT ? path.resolve(process.env.QA_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const agentCmd = process.env.QA_AGENT_CMD ?? "codex exec --full-auto";
const phaseTimeoutMs = Number(process.env.QA_PHASE_TIMEOUT_MIN ?? 90) * 60_000;
const maxRuns = Number(process.env.QA_MAX_RUNS ?? 40);
const qa = path.join(root, "scripts/qa.mjs");

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: root, ...opts });
    let out = "";
    child.stdout?.on("data", (d) => (out += d));
    child.stderr?.on("data", (d) => (out += d));
    child.on("close", (code) => resolve({ code, out }));
    child.on("error", (e) => resolve({ code: 127, out: String(e) }));
  });
}

function runAgent(logFile) {
  return new Promise((resolve) => {
    const log = createWriteStream(logFile);
    const child = spawn(`${agentCmd} ${JSON.stringify(PROMPT)}`, { cwd: root, shell: true, env: { ...process.env, QA_ROOT: root } });
    const timer = setTimeout(() => {
      log.write("\n[qa-auto] hết thời gian phase, dừng agent.\n");
      child.kill("SIGTERM");
    }, phaseTimeoutMs);
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (d) => {
        process.stdout.write(d);
        log.write(d);
      });
    }
    child.on("close", (code) => {
      clearTimeout(timer);
      log.end();
      resolve(code);
    });
    child.on("error", () => resolve(127));
  });
}

const logDir = path.join(root, "QA/.cache/logs");
mkdirSync(logDir, { recursive: true });
const cfg = loadConfig(root);
let runs = 0;

while (runs < maxRuns) {
  const next = await run("node", [qa, "next"]);
  const code = next.code;
  if (code === EXIT.DONE) {
    console.log("\n[qa-auto] Vòng SQA/QC đã kết thúc. Xem QA/13-RELEASE-DECISION.md.");
    process.exit(0);
  }
  if (code === EXIT.GATE || code === EXIT.STUCK) {
    process.stdout.write(`\n[qa-auto] Dừng, cần chủ dự án:\n${next.out}\n`);
    process.exit(code);
  }
  if (code !== EXIT.OK) {
    process.stdout.write(`\n[qa-auto] Lỗi điều phối:\n${next.out}\n`);
    process.exit(1);
  }
  const id = /PHASE (\d\d)/.exec(next.out)?.[1];
  const phase = cfg.phases.find((p) => p.id === id);
  runs += 1;
  console.log(`\n[qa-auto] ▶ Phase ${id}: ${phase?.title}  (lần chạy ${runs}/${maxRuns}, agent: ${agentCmd.split(" ")[0]})`);
  const failedBefore = loadState(root, cfg).phases[id].failedChecks;
  const agentExit = await runAgent(path.join(logDir, `${id}-${Date.now()}.log`));
  if (agentExit === 127) {
    console.error(`[qa-auto] Không chạy được lệnh agent: ${agentCmd}\nKiểm tra agent đã cài và đặt QA_AGENT_CMD cho đúng (xem QA/README.md). Phase ${id} giữ nguyên, chưa bị tính lần thất bại.`);
    process.exit(1);
  }

  const afterAgent = loadState(root, cfg).phases[id];
  if (afterAgent?.status === "in_progress" && afterAgent.failedChecks === failedBefore) {
    // Agent kết thúc mà chưa từng chạy qa:complete: tự chạy kiểm tra để phase không bị bỏ dở âm thầm.
    // (Nếu agent đã tự chạy và thất bại thì không tính thêm một lần thất bại nữa.)
    const done = await run("node", [qa, "complete", id]);
    process.stdout.write(done.out);
  }
  const after = loadState(root, cfg).phases[id];
  if (after.status === "in_progress") {
    after.failedChecks = Math.max(after.failedChecks, 0);
    console.log(`[qa-auto] Phase ${id} chưa đạt (agent thoát mã ${agentExit}); thử lại phiên mới. Tối đa ${MAX_FAILED_CHECKS} lần kiểm tra thất bại.`);
  }
}
console.log(`[qa-auto] Đạt giới hạn ${maxRuns} lần chạy; dừng để tránh vòng lặp vô hạn. Xem: npm run qa:status`);
process.exit(1);

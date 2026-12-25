import { spawnSync } from "node:child_process";

const image = "mcr.microsoft.com/playwright:v1.66.1-noble";
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--update-snapshots")) {
  throw new Error("Chỉ chấp nhận tùy chọn --update-snapshots sau khi chủ dự án duyệt baseline.");
}
const testCommand = args.length
  ? "npm ci && npm run e2e -- --update-snapshots"
  : "npm ci && npm run e2e";
const result = spawnSync(
  "docker",
  [
    "run",
    "--rm",
    "-v",
    `${process.cwd()}:/work`,
    "-v",
    "/work/node_modules",
    "-w",
    "/work",
    "-e",
    "CI=1",
    image,
    "bash",
    "-lc",
    testCommand,
  ],
  { stdio: "inherit" },
);

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);

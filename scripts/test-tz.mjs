// Chạy toàn bộ unit test ở hai múi giờ (quy ước dự án: Asia/Ho_Chi_Minh và một lần UTC).
// Viết bằng Node để chạy được trên cả Windows lẫn Linux/macOS.
import { spawnSync } from "node:child_process";

for (const TZ of ["Asia/Ho_Chi_Minh", "UTC"]) {
  console.log(`\n=== vitest, TZ=${TZ} ===`);
  const r = spawnSync("npx vitest run", { shell: true, stdio: "inherit", env: { ...process.env, TZ } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

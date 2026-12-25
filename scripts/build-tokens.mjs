// Tạo src/styles/tokens.css từ DESIGN.md bằng CLI của google-labs-code/design.md.
// Chạy: pnpm tokens
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = resolve(root, "node_modules/@google/design.md/dist/index.js");
const design = resolve(root, "DESIGN.md");
const out = resolve(root, "src/styles/tokens.css");

const css = execFileSync(process.execPath, [cli, "export", "--format", "css-tailwind", design], {
  encoding: "utf8",
});

// `static` giữ lại mọi biến trong :root, kể cả biến chưa có utility nào dùng,
// để lớp theme (sáng/tối) tham chiếu được bằng var(--color-*).
const banner = "/* Tạo tự động từ DESIGN.md bằng `pnpm tokens`. Không sửa tay. */\n";
mkdirSync(dirname(out), { recursive: true });
// Tailwind v4 coi `--spacing-*` là thang khoảng cách của chính nó, nên token `3xl: 64px`
// sẽ đè `max-w-3xl` (đáng lẽ 48rem) thành 64px -> list/dialog bị co hẹp.
// Đổi sang `--space-*` để không đụng namespace của Tailwind.
const themed = css.replace("@theme {", "@theme static {").replaceAll("--spacing-", "--space-");
writeFileSync(out, banner + themed);
console.log("Đã ghi", out);

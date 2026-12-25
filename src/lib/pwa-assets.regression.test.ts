import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("PWA static assets", () => {
  it("QA-006: mọi icon được manifest và HTML tham chiếu phải có trong public", () => {
    const publicDir = join(process.cwd(), "public");
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    const viteConfig = readFileSync(join(process.cwd(), "vite.config.ts"), "utf8");
    const referenced = [
      ...[...html.matchAll(/(?:href|src)=["']\.\/?([^"']+\.(?:svg|png))["']/g)].map((match) => match[1]),
      ...[...viteConfig.matchAll(/(?:includeAssets|src):?\s*["']([^"']+\.(?:svg|png))["']/g)].map((match) => match[1]),
    ];
    expect(referenced.length, "HTML/Vite source must reference at least one static icon").toBeGreaterThan(0);

    for (const asset of [...new Set(referenced)]) {
      expect(existsSync(join(publicDir, asset)), `${asset} must exist in public/`).toBe(true);
    }
  });
});

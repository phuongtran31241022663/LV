/**
 * Ràng tài liệu với dự án: tài liệu trỏ sai là tài liệu dẫn người và Agent đi sai.
 * Chỉ kiểm được thứ máy kiểm được (đường dẫn, mã yêu cầu, con số), không kiểm được ý nghĩa.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_OCCURRENCES } from "./domain/seriesLimit";

const root = process.cwd();
const SKIP = new Set(["node_modules", ".git", ".agents", "dist", "_pack", "test-results", "playwright-report"]);

function files(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path, pattern);
    return pattern.test(name) ? [path] : [];
  });
}

const read = (path: string) => readFileSync(path, "utf8");
const markdown = files(root, /\.md$/);
const withoutCode = (text: string) => text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");

describe("tài liệu khớp với dự án", () => {
  it("mọi liên kết tương đối trong .md đều trỏ tới tệp có thật", () => {
    const broken = markdown.flatMap((file) =>
      [...withoutCode(read(file)).matchAll(/\]\(([^)\s]+)\)/g)]
        .map((match) => match[1]!)
        .filter((target) => !/^[a-z]+:|^#/.test(target))
        .filter((target) => !existsSync(join(dirname(file), decodeURIComponent(target.split("#")[0]!))))
        .map((target) => `${relative(root, file)} -> ${target}`),
    );
    expect(broken).toEqual([]);
  });

  it("đường dẫn ghi trong AGENTS.md đều tồn tại", () => {
    const paths = [...read(join(root, "AGENTS.md")).matchAll(/`((?:src|tests|e2e|docs|scripts|QA|ADR)\/[^`\s*]+)`/g)].map((match) => match[1]!);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.filter((path) => !existsSync(join(root, path)))).toEqual([]);
  });

  it("mã yêu cầu được nhắc tới đều có định nghĩa", () => {
    const ID = /\b(?:FR|TC|NFR)-[A-Z]{3}-\d{3}\b|\bBR-\d{2}\b/g;
    const defined = new Set(
      ["02-requirements/FR.md", "02-requirements/SRS.md", "02-requirements/NFR.md", "07-testing/Test-Cases.md"].flatMap((file) =>
        read(join(root, "docs", file))
          .split("\n")
          .flatMap((line) => line.match(/^\|\s*\**((?:FR|TC|NFR)-[A-Z]{3}-\d{3}|BR-\d{2})\**\s*\|/)?.[1] ?? []),
      ),
    );
    const sources = [...markdown, ...["src", "tests", "e2e"].flatMap((dir) => files(join(root, dir), /\.tsx?$/))];
    const unknown = sources.flatMap((file) =>
      (read(file).match(ID) ?? []).filter((id) => !defined.has(id)).map((id) => `${relative(root, file)}: ${id}`),
    );
    expect(unknown).toEqual([]);
  });

  it("giới hạn số lần lặp trong BR-07 khớp với mã", () => {
    const rule = read(join(root, "docs/02-requirements/SRS.md")).split("\n").find((line) => line.startsWith("| BR-07 |"));
    expect(rule).toContain(`${MAX_OCCURRENCES} lần`);
  });
});

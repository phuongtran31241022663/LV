import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleAccessToken } from "../lib/googleAuth";
import {
  downloadSnapshot,
  findAppDataFile,
  googleFetchText,
  uploadSnapshot,
} from "./driveAdapter";

const TOKEN: GoogleAccessToken = {
  value: "test-token",
  expiresAt: Date.now() + 3_600_000,
  scope: "openid email profile https://www.googleapis.com/auth/drive.appdata",
};

function mockFetch(handler: (input: string, init?: RequestInit) => Response | Promise<Response>) {
  vi.stubGlobal("fetch", handler);
}

describe("driveAdapter: findAppDataFile", () => {
  it("trả null khi không có file", async () => {
    mockFetch(async () => new Response(JSON.stringify({ files: [] })));
    const result = await findAppDataFile(TOKEN, "lichviet-sync-v1.json");
    expect(result.file).toBeNull();
    expect(result.duplicateCount).toBe(0);
  });

  it("trả file khi có đúng 1 file", async () => {
    mockFetch(async () =>
      new Response(
        JSON.stringify({ files: [{ id: "f1", name: "lichviet-sync-v1.json", modifiedTime: "2026-12-20T00:00:00Z" }] })
      )
    );
    const result = await findAppDataFile(TOKEN, "lichviet-sync-v1.json");
    expect(result.file?.id).toBe("f1");
    expect(result.duplicateCount).toBe(0);
  });

  it("chọn file modifiedTime mới nhất khi duplicate, không xóa", async () => {
    mockFetch(async () =>
      new Response(
        JSON.stringify({
          files: [
            { id: "f1", name: "lichviet-sync-v1.json", modifiedTime: "2026-12-20T00:00:00Z" },
            { id: "f2", name: "lichviet-sync-v1.json", modifiedTime: "2026-12-21T00:00:00Z" },
            { id: "f3", name: "lichviet-sync-v1.json", modifiedTime: "2026-12-19T00:00:00Z" },
          ],
        })
      )
    );
    const result = await findAppDataFile(TOKEN, "lichviet-sync-v1.json");
    expect(result.file?.id).toBe("f2");
    expect(result.duplicateCount).toBe(2);
  });
});

describe("driveAdapter: googleFetchText", () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    vi.stubGlobal("fetch", realFetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("trả về text khi HTTP 200", async () => {
    mockFetch(async () => new Response("hello world", { status: 200 }));
    const text = await googleFetchText(TOKEN, "https://example.com");
    expect(text).toBe("hello world");
  });

  it("ném lỗi khi HTTP 401", async () => {
    mockFetch(async () =>
      new Response(JSON.stringify({ error: { message: "Unauthorized" } }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    );
    await expect(googleFetchText(TOKEN, "https://example.com")).rejects.toThrow();
  });
});

describe("driveAdapter: downloadSnapshot", () => {
  it("trả về nội dung text khi file nhỏ hơn 5 MB", async () => {
    mockFetch(async () => new Response('{"version":1}', { status: 200 }));
    const content = await downloadSnapshot(TOKEN, "file1");
    expect(content).toBe('{"version":1}');
  });

  it("ném lỗi khi vượt quá 5 MB", async () => {
    const bigContent = "x".repeat(6 * 1024 * 1024);
    mockFetch(async () => new Response(bigContent, { status: 200 }));
    await expect(downloadSnapshot(TOKEN, "file1")).rejects.toThrow(/5 MB/);
  });
});

describe("driveAdapter: uploadSnapshot", () => {
  it("tạo file mới khi không có existingFileId", async () => {
    let capturedBody = "";
    mockFetch(async (input, init) => {
      capturedBody = String(init?.body ?? "");
      return new Response(JSON.stringify({ id: "new-file" }), { status: 200 });
    });
    const result = await uploadSnapshot(TOKEN, "lichviet-sync-v1.json", '{"version":1}');
    expect(result.id).toBe("new-file");
    expect(capturedBody).toContain('"parents":["appDataFolder"]');
    expect(capturedBody).toContain('{"version":1}');
  });

  it("cập nhật file hiện có khi có existingFileId", async () => {
    let capturedUrl = "";
    mockFetch(async (input) => {
      capturedUrl = String(input);
      return new Response(JSON.stringify({ id: "existing-file" }), { status: 200 });
    });
    const result = await uploadSnapshot(TOKEN, "lichviet-sync-v1.json", '{"version":1}', "existing-file");
    expect(result.id).toBe("existing-file");
    expect(capturedUrl).toContain("/upload/drive/v3/files/existing-file");
    expect(capturedUrl).toContain("uploadType=multipart");
  });

  it.fails("QA-015: upload retry khi lỗi mạng tạm thời để không mất lần đồng bộ", async () => {
    let calls = 0;
    mockFetch(async () => {
      calls += 1;
      if (calls === 1) return new Response("temporary failure", { status: 503 });
      return new Response(JSON.stringify({ id: "retried-file" }), { status: 200 });
    });
    await expect(uploadSnapshot(TOKEN, "lichviet-sync-v1.json", '{"version":1}')).resolves.toMatchObject({ id: "retried-file" });
    expect(calls).toBe(2);
  });
});

import { describe, expect, it } from "vitest";
import { parseSnapshot } from "./backup";

describe("backup format", () => {
  it("rejects malformed and unsupported backups", () => {
    expect(() => parseSnapshot("not json")).toThrow("JSON hợp lệ");
    expect(() => parseSnapshot(JSON.stringify({ version: 99 }))).toThrow("Không hỗ trợ phiên bản");
  });

  it("accepts an empty v1 backup", () => {
    const snapshot = parseSnapshot(JSON.stringify({
      version: 1,
      exportedAt: 1,
      calendars: [],
      events: [],
      tasks: [],
      activities: [],
      settings: [],
    }));
    expect(snapshot.version).toBe(1);
    expect(snapshot.activities).toEqual([]);
  });
});

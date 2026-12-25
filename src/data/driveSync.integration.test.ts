import { afterEach, describe, expect, it, vi } from "vitest";
import type { GoogleAccessToken } from "../lib/googleAuth";
import type { Repository, RepositorySyncChanges } from "./Repository";
import { syncDrive } from "./driveSync";

type Row = { id: string; [key: string]: unknown };

function repositoryWithCalendar(): Repository {
  const stores = new Map<string, Map<string, Row>>([
    ["calendars", new Map([["c1", { id: "c1", name: "Lịch local", createdAt: 1, updatedAt: 10, deletedAt: null }]])],
  ]);
  const store = (name: string) => {
    const current = stores.get(name) ?? new Map<string, Row>();
    stores.set(name, current);
    return current;
  };
  return {
    get: async (name: string, id: string) => store(name).get(id) ?? null,
    list: async (name: string) => [...store(name).values()],
    put: async (name: string, entity: { id: string }) => void store(name).set(entity.id, entity as Row),
    softDelete: async () => undefined,
    restore: async () => undefined,
    permanentDelete: async (name: string, id: string) => void store(name).delete(id),
    purgeExpired: async () => ({ calendars: 0, events: 0, tasks: 0, activities: 0, tombstones: 0 }),
    close: () => undefined,
    listTombstones: async () => [...store("tombstones").values()],
    putTombstone: async (tombstone: { id: string }) => void store("tombstones").set(tombstone.id, tombstone),
    deleteTombstone: async (id: string) => void store("tombstones").delete(id),
    applySyncChanges: async (changes: RepositorySyncChanges) => {
      for (const tombstone of changes.tombstones) store("tombstones").set(tombstone.id, tombstone);
      for (const id of changes.deleteTombstoneIds) store("tombstones").delete(id);
      for (const change of changes.entities) store(change.store).set(change.entity.id, change.entity as Row);
    },
  } as unknown as Repository;
}

describe("Drive sync integration", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("pulls an empty appDataFolder, applies local data and uploads the merged snapshot", async () => {
    const requests: Array<{ url: string; method: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        requests.push({ url, method });
        if (url.includes("/drive/v3/files?") && method === "GET") {
          return new Response(JSON.stringify({ files: [] }), { status: 200 });
        }
        if (method === "POST") {
          return new Response(JSON.stringify({ id: "file-1", name: "lichviet-sync-v1.json" }), { status: 200 });
        }
        return new Response("", { status: 200 });
      }),
    );

    const result = await syncDrive(
      repositoryWithCalendar(),
      { value: "test-token", expiresAt: Date.now() + 60_000, scope: "drive.appdata" } as GoogleAccessToken,
      { maxRetries: 1 },
    );

    expect(result.remote).toBeNull();
    expect(result.merged.calendars[0]?.id).toBe("c1");
    expect(requests.filter((request) => request.method === "GET")).toHaveLength(3);
    expect(requests.some((request) => request.method === "POST")).toBe(true);
  });
});

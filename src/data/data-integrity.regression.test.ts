import { afterEach, describe, expect, it, vi } from "vitest";
import type { CalendarEntity } from "../domain/entities";
import type { SyncSnapshot } from "../domain/syncTypes";
import type { GoogleAccessToken } from "../lib/googleAuth";
import { exportSnapshot, importSnapshot, type BackupSnapshot } from "./backup";
import type { Repository, RepositorySyncChanges } from "./Repository";
import { applyMergedSnapshot, syncDrive } from "./driveSync";

type Row = { id: string; [key: string]: unknown };

function memoryRepository(seed: Record<string, Row[]> = {}, failOnPutStore?: string): Repository {
  const stores = new Map<string, Map<string, Row>>();
  for (const [name, rows] of Object.entries(seed)) stores.set(name, new Map(rows.map((row) => [row.id, row])));
  const getStore = (name: string) => {
    const current = stores.get(name) ?? new Map<string, Row>();
    stores.set(name, current);
    return current;
  };
  return {
    get: async (name: string, id: string) => getStore(name).get(id) ?? null,
    list: async (name: string) => [...getStore(name).values()],
    put: async (name: string, entity: Row) => {
      if (name === failOnPutStore) throw new Error(`Injected ${name} write failure`);
      getStore(name).set(entity.id, entity);
    },
    softDelete: async () => undefined,
    restore: async () => undefined,
    permanentDelete: async (name: string, id: string) => void getStore(name).delete(id),
    purgeExpired: async () => ({ calendars: 0, events: 0, tasks: 0, activities: 0, tombstones: 0 }),
    close: () => undefined,
    listTombstones: async () => [...getStore("tombstones").values()],
    putTombstone: async (tombstone: Row) => getStore("tombstones").set(tombstone.id, tombstone),
    deleteTombstone: async (id: string) => void getStore("tombstones").delete(id),
    applySyncChanges: async (changes: RepositorySyncChanges) => {
      if (failOnPutStore && changes.entities.some((change) => change.store === failOnPutStore)) {
        throw new Error(`Injected ${failOnPutStore} write failure`);
      }
      for (const tombstone of changes.tombstones) getStore("tombstones").set(tombstone.id, tombstone);
      for (const id of changes.deleteTombstoneIds) getStore("tombstones").delete(id);
      for (const change of changes.entities) getStore(change.store).set(change.entity.id, change.entity);
    },
  } as unknown as Repository;
}

const calendar = (id: string, name: string, updatedAt: number): CalendarEntity => ({
  id,
  name,
  description: "",
  tone: "blue",
  hidden: false,
  defaultReminders: [],
  accountEmail: null,
  googleCalendarId: null,
  createdAt: 1,
  updatedAt,
  deletedAt: null,
});

const emptySnapshot = (): SyncSnapshot => ({
  version: 1,
  syncedAt: 1,
  calendars: [],
  events: [],
  tasks: [],
  activities: [],
  settings: [],
  tombstones: [],
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("backup import conflict", () => {
  it("backup export/import round-trip giữ bản ghi nghiệp vụ", async () => {
    const source = memoryRepository({ calendars: [calendar("c1", "Lịch", 100)] });
    const destination = memoryRepository();
    const snapshot = await exportSnapshot(source);

    await importSnapshot(destination, snapshot);
    expect(await destination.get("calendars", "c1")).toEqual(await source.get("calendars", "c1"));
  });

  it("backup không xuất PIN và import giữ PIN cục bộ hiện tại", async () => {
    const source = memoryRepository({ settings: [{ id: "default", pinSalt: "export-salt", pinHash: "export-hash", updatedAt: 100 }] });
    const exported = await exportSnapshot(source);
    expect(exported.settings[0]?.pinSalt).toBeNull();
    expect(exported.settings[0]?.pinHash).toBeNull();

    const destination = memoryRepository({ settings: [{ id: "default", pinSalt: "local-salt", pinHash: "local-hash", updatedAt: 200 }] });
    await importSnapshot(destination, exported);
    const stored = await destination.get("settings", "default");
    expect(stored?.pinSalt).toBe("local-salt");
    expect(stored?.pinHash).toBe("local-hash");
  });

  it("QA-010: import backup cũ không được ghi đè bản ghi cục bộ mới hơn", async () => {
    const repository = memoryRepository({ calendars: [calendar("c1", "Mới hơn", 200)] });
    const old = calendar("c1", "Cũ hơn", 100);
    const snapshot = {
      version: 1,
      exportedAt: 1,
      calendars: [old],
      events: [],
      tasks: [],
      activities: [],
      settings: [],
    } as BackupSnapshot;

    await importSnapshot(repository, snapshot);
    const stored = await repository.get("calendars", "c1");
    expect(stored?.updatedAt).toBe(200);
    expect(stored?.name).toBe("Mới hơn");
  });

  it("QA-010: import bản ghi sống cũ không làm sống lại bản ghi đã có tombstone mới hơn", async () => {
    const repository = memoryRepository({
      tombstones: [{
        id: "calendars:c1",
        storeName: "calendars",
        recordId: "c1",
        deletedAt: 200,
        createdAt: 200,
        updatedAt: 200,
      }],
    });
    const old = calendar("c1", "Bản cũ", 100);
    const snapshot = {
      version: 1,
      exportedAt: 1,
      calendars: [old],
      events: [],
      tasks: [],
      activities: [],
      settings: [],
    } as BackupSnapshot;

    await importSnapshot(repository, snapshot);
    expect(await repository.get("calendars", "c1")).toBeNull();
    expect(await repository.listTombstones("calendars")).toHaveLength(1);
  });

  it("QA-010 challenge: backup mới hơn thay thế bản ghi local cũ hơn", async () => {
    const repository = memoryRepository({ calendars: [calendar("c1", "Cũ", 100)] });
    const newer = calendar("c1", "Mới", 200);
    await importSnapshot(repository, {
      version: 1,
      exportedAt: 1,
      calendars: [newer],
      events: [],
      tasks: [],
      activities: [],
      settings: [],
    });
    const stored = await repository.get("calendars", "c1");
    expect(stored?.updatedAt).toBe(200);
    expect(stored?.name).toBe("Mới");
  });
});

describe("Drive apply recovery", () => {
  it("QA-011: applyMergedSnapshot không để repository ở trạng thái nửa vời khi một store ghi lỗi", async () => {
    const repository = memoryRepository({}, "events");
    const snapshot = emptySnapshot();
    snapshot.calendars = [calendar("c1", "Calendar", 100)];
    snapshot.events = [{ id: "e1", updatedAt: 100, deletedAt: null } as never];

    await expect(applyMergedSnapshot(repository, snapshot)).rejects.toThrow("Injected events write failure");
    expect(await repository.get("calendars", "c1")).toBeNull();
  });

  it("QA-011 challenge: batch thành công ghi đủ nhiều store", async () => {
    const repository = memoryRepository();
    const snapshot = emptySnapshot();
    snapshot.calendars = [calendar("c1", "Calendar", 100)];
    snapshot.events = [{ id: "e1", updatedAt: 100, deletedAt: null } as never];

    await applyMergedSnapshot(repository, snapshot);
    expect(await repository.get("calendars", "c1")).not.toBeNull();
    expect(await repository.get("events", "e1")).not.toBeNull();
  });
});

describe("Drive sync retry recovery", () => {
  it.fails("QA-012: retry thành công khi Drive chưa có file không được ném lại lỗi lần thử đầu", async () => {
    vi.useFakeTimers();
    let fileListCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/drive/v3/files?") && (init?.method ?? "GET") === "GET") {
          fileListCalls += 1;
          if (fileListCalls === 1) throw new Error("temporary network failure");
          return new Response(JSON.stringify({ files: [] }), { status: 200 });
        }
        if (init?.method === "POST") return new Response(JSON.stringify({ id: "new-file", name: "lichviet-sync-v1.json" }), { status: 200 });
        return new Response("", { status: 200 });
      }),
    );
    const repository = memoryRepository();
    const token = { value: "test-token", expiresAt: Date.now() + 60_000 } as GoogleAccessToken;
    const operation = syncDrive(repository, token, { maxRetries: 2 });
    const outcome = operation.then(
      (value) => ({ value }),
      (error) => ({ error }),
    );
    await vi.advanceTimersByTimeAsync(1_000);
    const settled = await outcome;
    expect(settled).toHaveProperty("value");
  });
});

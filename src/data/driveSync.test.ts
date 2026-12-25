import { describe, expect, it, vi } from "vitest";
import type { Repository } from "./Repository";
import type { SyncSnapshot } from "../domain/syncTypes";
import {
  createSyncSnapshot,
  validateSnapshot,
} from "./driveSync";

type SeedRow = { id: string; [key: string]: unknown };
function memoryRepository(seed: { calendars?: SeedRow[]; events?: SeedRow[]; tasks?: SeedRow[]; activities?: SeedRow[]; settings?: SeedRow[]; tombstones?: SeedRow[] }): Repository {
  const stores: Record<string, Map<string, unknown>> = {
    calendars: new Map((seed.calendars ?? []).map((row) => [row.id, row])),
    events: new Map((seed.events ?? []).map((row) => [row.id, row])),
    tasks: new Map((seed.tasks ?? []).map((row) => [row.id, row])),
    activities: new Map((seed.activities ?? []).map((row) => [row.id, row])),
    settings: new Map((seed.settings ?? []).map((row) => [row.id, row])),
  };
  const store = (name: string) => (stores[name] ??= new Map());
  return {
    get: async (name: string, id: string) => (store(name).get(id) ?? null),
    list: async (name: string) => [...store(name).values()],
    put: async (name: string, entity: unknown) => void store(name).set((entity as { id: string }).id, entity),
    softDelete: async () => undefined,
    restore: async () => undefined,
    permanentDelete: async () => undefined,
    purgeExpired: async () => ({}),
    close: () => undefined,
    listTombstones: async () => [...(stores.tombstones ?? new Map()).values()] as unknown[],
    putTombstone: async (tombstone: unknown) => void ((stores.tombstones ??= new Map()).set((tombstone as { id: string }).id, tombstone)),
    deleteTombstone: async (id: string) => void (stores.tombstones ?? new Map()).delete(id),
  } as unknown as Repository;
}

const EMPTY_SNAPSHOT: SyncSnapshot = {
  version: 1,
  syncedAt: 0,
  calendars: [],
  events: [],
  tasks: [],
  activities: [],
  settings: [],
  tombstones: [],
};

describe("driveSync: validateSnapshot", () => {
  it("chấp nhận snapshot hợp lệ", () => {
    const result = validateSnapshot(EMPTY_SNAPSHOT);
    expect(result.version).toBe(1);
  });

  it("từ chối JSON không phải đối tượng", () => {
    expect(() => validateSnapshot(null)).toThrow();
    expect(() => validateSnapshot("string")).toThrow();
    expect(() => validateSnapshot([1, 2])).toThrow();
  });

  it("từ chối version sai", () => {
    expect(() => validateSnapshot({ ...EMPTY_SNAPSHOT, version: 2 })).toThrow();
  });

  it("từ chối thiếu syncedAt", () => {
    const bad: Partial<SyncSnapshot> = { ...EMPTY_SNAPSHOT };
    delete bad.syncedAt;
    expect(() => validateSnapshot(bad)).toThrow();
  });

  it("từ chối thiếu mảng store", () => {
    const bad: Partial<SyncSnapshot> = { ...EMPTY_SNAPSHOT };
    delete bad.calendars;
    expect(() => validateSnapshot(bad)).toThrow();
  });

  it("từ chối phần tử thiếu id", () => {
    const bad: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [{ name: "Test", updatedAt: 1, deletedAt: null } as never],
    };
    expect(() => validateSnapshot(bad)).toThrow();
  });

  it("từ chối phần tử có updatedAt không hợp lệ", () => {
    const bad: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [{ id: "c1", updatedAt: "not-a-number", deletedAt: null } as never],
    };
    expect(() => validateSnapshot(bad)).toThrow();
  });
});

describe("driveSync: createSyncSnapshot", () => {
  it("loại bỏ pinHash, pinSalt, linkedAccounts, defaultAccountEmail", async () => {
    const repo = memoryRepository({
      settings: [{ id: "default", pinSalt: "salt", pinHash: "hash", linkedAccounts: [], defaultAccountEmail: "a@b.c", defaultView: "week", weekStart: 1, showWeekend: true, use24h: true, showTaskLayer: true, theme: "light", defaultEventReminderMin: null, defaultAllDayReminderTime: "09:00", createdAt: 1, updatedAt: 1, deletedAt: null }],
    });
    const snapshot = await createSyncSnapshot(repo);
    const settings = snapshot.settings[0] as { pinSalt?: unknown; pinHash?: unknown; linkedAccounts?: unknown; defaultAccountEmail?: unknown };
    expect(settings.pinSalt).toBeUndefined();
    expect(settings.pinHash).toBeUndefined();
    expect(settings.linkedAccounts).toBeUndefined();
    expect(settings.defaultAccountEmail).toBeUndefined();
  });

  it("loại bỏ accountEmail, googleCalendarId từ calendars", async () => {
    const repo = memoryRepository({
      calendars: [{ id: "c1", name: "Test", accountEmail: "a@b.c", googleCalendarId: "gcal1", tone: "blue", hidden: false, defaultReminders: [], description: "", createdAt: 1, updatedAt: 1, deletedAt: null }],
    });
    const snapshot = await createSyncSnapshot(repo);
    const cal = snapshot.calendars[0] as { accountEmail?: unknown; googleCalendarId?: unknown };
    expect(cal.accountEmail).toBeUndefined();
    expect(cal.googleCalendarId).toBeUndefined();
  });

  it("loại bỏ googleEventId, googleCalendarId, googleEtag, googleUpdatedAt từ events", async () => {
    const repo = memoryRepository({
      events: [{ id: "e1", calendarId: "c1", title: "T", date: "2026-12-20", endDate: "2026-12-20", allDay: false, start: 540, end: 600, note: "", location: null, busy: "busy", recurrence: [], reminders: [], googleEventId: "g1", googleCalendarId: "gcal1", googleEtag: "etag", googleUpdatedAt: 1, createdAt: 1, updatedAt: 1, deletedAt: null }],
    });
    const snapshot = await createSyncSnapshot(repo);
    const ev = snapshot.events[0] as { googleEventId?: unknown; googleCalendarId?: unknown; googleEtag?: unknown; googleUpdatedAt?: unknown };
    expect(ev.googleEventId).toBeUndefined();
    expect(ev.googleCalendarId).toBeUndefined();
    expect(ev.googleEtag).toBeUndefined();
    expect(ev.googleUpdatedAt).toBeUndefined();
  });

  it("loại bỏ googleAccountEmail, googleTaskListId, googleTaskId, googleEtag, googleUpdatedAt từ tasks", async () => {
    const repo = memoryRepository({
      tasks: [{ id: "t1", title: "T", note: "", color: null, parentId: null, dueDate: null, dueTime: null, done: false, completedAt: null, important: false, urgent: false, googleAccountEmail: "a@b.c", googleTaskListId: "tl1", googleTaskId: "gt1", googleEtag: "etag", googleUpdatedAt: 1, createdAt: 1, updatedAt: 1, deletedAt: null }],
    });
    const snapshot = await createSyncSnapshot(repo);
    const task = snapshot.tasks[0] as { googleAccountEmail?: unknown; googleTaskListId?: unknown; googleTaskId?: unknown; googleEtag?: unknown; googleUpdatedAt?: unknown };
    expect(task.googleAccountEmail).toBeUndefined();
    expect(task.googleTaskListId).toBeUndefined();
    expect(task.googleTaskId).toBeUndefined();
    expect(task.googleEtag).toBeUndefined();
    expect(task.googleUpdatedAt).toBeUndefined();
  });
});
it("driveSync giữ dấu deletedWithCalendarAt để thiết bị khác không xóa bên Google", async () => {
  const repo = memoryRepository({
    events: [{ id: "e1", updatedAt: 9, deletedAt: 9, deletedWithCalendarAt: 9 }],
  });
  const snapshot = await createSyncSnapshot(repo);
  expect(snapshot.events[0]).toMatchObject({ deletedWithCalendarAt: 9 });
});

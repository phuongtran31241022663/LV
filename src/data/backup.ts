import type {
  ActivityEntity,
  CalendarEntity,
  EventEntity,
  SettingsEntity,
  TaskEntity,
  TombstoneEntity,
} from "../domain/entities";
import type { Repository } from "./Repository";

export const BACKUP_VERSION = 1;

export type BackupSnapshot = {
  version: typeof BACKUP_VERSION;
  exportedAt: number;
  calendars: CalendarEntity[];
  events: EventEntity[];
  tasks: TaskEntity[];
  activities: ActivityEntity[];
  settings: Array<Omit<SettingsEntity, "pinSalt" | "pinHash"> & { pinSalt: null; pinHash: null }>;
  tombstones?: TombstoneEntity[];
};

export type ImportResult = {
  calendars: number;
  events: number;
  tasks: number;
  activities: number;
  settings: number;
};

function withoutPin(entity: SettingsEntity): BackupSnapshot["settings"][number] {
  return { ...entity, pinSalt: null, pinHash: null };
}

export async function exportSnapshot(repository: Repository): Promise<BackupSnapshot> {
  const [calendars, events, tasks, activities, settings, tombstones] = await Promise.all([
    repository.list("calendars", { includeDeleted: true }),
    repository.list("events", { includeDeleted: true }),
    repository.list("tasks", { includeDeleted: true }),
    repository.list("activities", { includeDeleted: true }),
    repository.list("settings", { includeDeleted: true }),
    repository.listTombstones(),
  ]);
  return {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    calendars: calendars as CalendarEntity[],
    events: events as EventEntity[],
    tasks: tasks as TaskEntity[],
    activities: activities as ActivityEntity[],
    settings: (settings as SettingsEntity[]).map(withoutPin),
    tombstones,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isEntity(value: unknown): value is { id: string; createdAt: number; updatedAt: number; deletedAt: number | null } {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    Number.isFinite(value.createdAt) &&
    Number.isFinite(value.updatedAt) &&
    (value.deletedAt === null || Number.isFinite(value.deletedAt))
  );
}

function entityArray<T extends { id: string }>(value: unknown, name: string, validate: (value: Record<string, unknown>) => boolean): T[] {
  if (!Array.isArray(value) || !value.every((item) => isEntity(item) && validate(item))) throw new Error(`Bản sao không hợp lệ ở mục ${name}.`);
  return value as unknown as T[];
}

const isTone = (value: unknown): boolean => ["blue", "green", "coral", "amber", "pink", "teal"].includes(String(value));

export function parseSnapshot(raw: string): BackupSnapshot {
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("Tệp sao lưu không phải JSON hợp lệ.");
  }
  if (!isRecord(value) || value.version !== BACKUP_VERSION) {
    throw new Error(`Không hỗ trợ phiên bản sao lưu này (cần v${BACKUP_VERSION}).`);
  }
  if (typeof value.exportedAt !== "number" || !Number.isFinite(value.exportedAt)) throw new Error("Bản sao thiếu thời điểm xuất dữ liệu.");
  return {
    version: BACKUP_VERSION,
    exportedAt: value.exportedAt,
    calendars: entityArray<CalendarEntity>(value.calendars, "calendars", (item) => typeof item.name === "string" && isTone(item.tone)),
    events: entityArray<EventEntity>(value.events, "events", (item) => typeof item.title === "string" && typeof item.date === "string" && typeof item.calendarId === "string" && Array.isArray(item.recurrence) && Array.isArray(item.reminders)),
    tasks: entityArray<TaskEntity>(value.tasks, "tasks", (item) => typeof item.title === "string" && typeof item.done === "boolean"),
    activities: entityArray<ActivityEntity>(value.activities, "activities", (item) => typeof item.title === "string" && typeof item.date === "string"),
    settings: entityArray<BackupSnapshot["settings"][number]>(value.settings, "settings", (item) => item.id === "default"),
    tombstones: entityArray<TombstoneEntity>(value.tombstones ?? [], "tombstones", (item) =>
      ["calendars", "events", "tasks", "activities"].includes(String(item.storeName)) && typeof item.recordId === "string",
    ),
  };
}

/** Nhập theo kiểu hợp nhất; không xóa dữ liệu đang có và không ghi đè PIN hiện tại. */
export async function importSnapshot(repository: Repository, snapshot: BackupSnapshot): Promise<ImportResult> {
  const result: ImportResult = { calendars: 0, events: 0, tasks: 0, activities: 0, settings: 0 };

  async function localVersion(store: "calendars" | "events" | "tasks" | "activities", id: string): Promise<number> {
    const [current, tombstones] = await Promise.all([repository.get(store, id), repository.listTombstones(store)]);
    const tombstone = tombstones.find((item) => item.recordId === id);
    return Math.max(current?.updatedAt ?? Number.NEGATIVE_INFINITY, tombstone?.updatedAt ?? Number.NEGATIVE_INFINITY);
  }

  async function importEntity<K extends "calendars" | "events" | "tasks" | "activities">(
    store: K,
    entity: Awaited<ReturnType<Repository["get"]>> & { id: string; updatedAt: number; deletedAt: number | null },
  ): Promise<void> {
    if (entity.updatedAt <= await localVersion(store, entity.id)) return;
    await repository.put(store, entity as never);
    await repository.deleteTombstone(`${store}:${entity.id}`);
    result[store] += 1;
  }

  for (const entity of snapshot.calendars) await importEntity("calendars", entity);
  for (const entity of snapshot.events) await importEntity("events", entity);
  for (const entity of snapshot.tasks) await importEntity("tasks", entity);
  for (const entity of snapshot.activities) await importEntity("activities", entity);

  for (const imported of snapshot.settings) {
    const current = await repository.get("settings", imported.id);
    if (current && imported.updatedAt <= current.updatedAt) continue;
    const next: SettingsEntity = {
      ...imported,
      pinSalt: current?.pinSalt ?? null,
      pinHash: current?.pinHash ?? null,
    };
    await repository.put("settings", next);
    result.settings += 1;
  }

  for (const tombstone of snapshot.tombstones ?? []) {
    if (tombstone.updatedAt <= await localVersion(tombstone.storeName, tombstone.recordId)) continue;
    await repository.permanentDelete(tombstone.storeName, tombstone.recordId);
    await repository.putTombstone(tombstone);
  }

  return result;
}

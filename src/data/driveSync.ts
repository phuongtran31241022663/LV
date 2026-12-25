import type { Repository, RepositorySyncChanges } from "./Repository";
import type {
  ActivityEntity,
  CalendarEntity,
  EventEntity,
  SettingsEntity,
  TaskEntity,
  TombstoneEntity,
} from "../domain/entities";
import type { SyncSnapshot, SanitizedCalendar, SanitizedEvent, SanitizedTask, SanitizedSettings } from "../domain/syncTypes";
import type { GoogleAccessToken } from "../lib/googleAuth";
import { mergeSnapshots } from "../domain/merge";
import {
  downloadSnapshot,
  findAppDataFile,
  googleFetchText,
  uploadSnapshot,
} from "./driveAdapter";

const SNAPSHOT_FILENAME = "lichviet-sync-v1.json";
const MAX_RECORDS = 100_000;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Sanitize CalendarEntity: loại accountEmail, googleCalendarId (metadata Google cục bộ). */
function sanitizeCalendar(e: CalendarEntity): unknown {
  return {
    id: e.id,
    name: e.name,
    description: e.description,
    tone: e.tone,
    hidden: e.hidden,
    defaultReminders: e.defaultReminders,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    deletedAt: e.deletedAt,
  };
}

/** Sanitize EventEntity: loại googleEventId, googleCalendarId, googleEtag, googleUpdatedAt. */
function sanitizeEvent(e: EventEntity): unknown {
  return {
    id: e.id,
    calendarId: e.calendarId,
    title: e.title,
    date: e.date,
    endDate: e.endDate,
    allDay: e.allDay,
    start: e.start,
    end: e.end,
    note: e.note,
    location: e.location,
    busy: e.busy,
    recurrence: e.recurrence,
    reminders: e.reminders,
    deletedWithCalendarAt: e.deletedWithCalendarAt,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    deletedAt: e.deletedAt,
  };
}

/** Sanitize TaskEntity: loại googleAccountEmail, googleTaskListId, googleTaskId, googleEtag, googleUpdatedAt. */
function sanitizeTask(e: TaskEntity): unknown {
  return {
    id: e.id,
    title: e.title,
    note: e.note,
    color: e.color,
    parentId: e.parentId,
    dueDate: e.dueDate,
    dueTime: e.dueTime,
    done: e.done,
    completedAt: e.completedAt,
    important: e.important,
    urgent: e.urgent,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    deletedAt: e.deletedAt,
  };
}

/** Sanitized SettingsEntity: loại pinSalt, pinHash, linkedAccounts, defaultAccountEmail. */
function sanitizeSettings(e: SettingsEntity): unknown {
  return {
    id: e.id,
    defaultView: e.defaultView,
    weekStart: e.weekStart,
    showWeekend: e.showWeekend,
    use24h: e.use24h,
    showTaskLayer: e.showTaskLayer,
    theme: e.theme,
    defaultEventReminderMin: e.defaultEventReminderMin,
    defaultAllDayReminderTime: e.defaultAllDayReminderTime,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    deletedAt: e.deletedAt,
  };
}

export async function createSyncSnapshot(repository: Repository): Promise<SyncSnapshot> {
  const [calendars, events, tasks, activities, settings, tombstones] = await Promise.all([
    repository.list("calendars", { includeDeleted: true }),
    repository.list("events", { includeDeleted: true }),
    repository.list("tasks", { includeDeleted: true }),
    repository.list("activities", { includeDeleted: true }),
    repository.list("settings", { includeDeleted: true }),
    repository.listTombstones(),
  ]);

  return {
    version: 1,
    syncedAt: Date.now(),
    calendars: (calendars as CalendarEntity[]).map(sanitizeCalendar) as unknown as SanitizedCalendar[],
    events: (events as EventEntity[]).map(sanitizeEvent) as unknown as SanitizedEvent[],
    tasks: (tasks as TaskEntity[]).map(sanitizeTask) as unknown as SanitizedTask[],
    activities: activities as ActivityEntity[],
    settings: (settings as SettingsEntity[]).map(sanitizeSettings) as unknown as SanitizedSettings[],
    tombstones: tombstones as TombstoneEntity[],
  } as SyncSnapshot;
}

function validateEntityFields(value: unknown, name: string): void {
  if (!isRecord(value)) throw new Error(`Phần tử ${name} không phải đối tượng.`);
  if (typeof value.id !== "string") throw new Error(`Phần tử ${name} thiếu id.`);
  if (typeof value.updatedAt !== "number" || !Number.isFinite(value.updatedAt)) {
    throw new Error(`Phần tử ${name} có updatedAt không hợp lệ.`);
  }
  if (value.deletedAt !== null && (typeof value.deletedAt !== "number" || !Number.isFinite(value.deletedAt))) {
    throw new Error(`Phần tử ${name} có deletedAt không hợp lệ.`);
  }
}

export function validateSnapshot(value: unknown): SyncSnapshot {
  if (!isRecord(value)) throw new Error("Tệp đồng bộ không phải JSON đối tượng.");
  if (value.version !== 1) throw new Error("Phiên bản snapshot không được hỗ trợ.");
  if (typeof value.syncedAt !== "number" || !Number.isFinite(value.syncedAt)) {
    throw new Error("Tệp đồng bộ thiếu syncedAt.");
  }

  const stores = ["calendars", "events", "tasks", "activities", "settings", "tombstones"] as const;
  let total = 0;

  for (const storeName of stores) {
    const arr = value[storeName];
    if (!Array.isArray(arr)) throw new Error(`Tệp đồng bộ thiếu mảng ${storeName}.`);
    for (const item of arr) {
      validateEntityFields(item, storeName);
      total += 1;
    }
  }

  if (total > MAX_RECORDS) throw new Error("Tệp đồng bộ chứa quá nhiều bản ghi.");
  return value as SyncSnapshot;
}

/** Rehydrate CalendarEntity: gán lại metadata Google cục bộ từ bản ghi hiện tại. */
function rehydrateCalendar(
  sanitized: SanitizedCalendar,
  existing: CalendarEntity | null
): CalendarEntity {
  return {
    ...sanitized,
    accountEmail: existing?.accountEmail ?? null,
    googleCalendarId: existing?.googleCalendarId ?? null,
  };
}

/** Rehydrate EventEntity: gán lại metadata Google cục bộ từ bản ghi hiện tại. */
function rehydrateEvent(
  sanitized: SanitizedEvent,
  existing: EventEntity | null
): EventEntity {
  return {
    ...sanitized,
    googleEventId: existing?.googleEventId ?? null,
    googleCalendarId: existing?.googleCalendarId ?? null,
    googleEtag: existing?.googleEtag ?? null,
    googleUpdatedAt: existing?.googleUpdatedAt ?? null,
  };
}

/** Rehydrate TaskEntity: gán lại metadata Google cục bộ từ bản ghi hiện tại. */
function rehydrateTask(
  sanitized: SanitizedTask,
  existing: TaskEntity | null
): TaskEntity {
  return {
    ...sanitized,
    googleAccountEmail: existing?.googleAccountEmail ?? null,
    googleTaskListId: existing?.googleTaskListId ?? null,
    googleTaskId: existing?.googleTaskId ?? null,
    googleEtag: existing?.googleEtag ?? null,
    googleUpdatedAt: existing?.googleUpdatedAt ?? null,
  };
}

/** Rehydrate SettingsEntity: giữ PIN cục bộ, linkedAccounts, defaultAccountEmail. */
function rehydrateSettings(
  sanitized: SanitizedSettings,
  existing: SettingsEntity | null
): SettingsEntity {
  return {
    ...sanitized,
    pinSalt: existing?.pinSalt ?? null,
    pinHash: existing?.pinHash ?? null,
    linkedAccounts: existing?.linkedAccounts ?? [],
    defaultAccountEmail: existing?.defaultAccountEmail ?? "",
  };
}

export async function applyMergedSnapshot(
  repository: Repository,
  snapshot: SyncSnapshot
): Promise<void> {
  const changes: RepositorySyncChanges = {
    entities: [],
    tombstones: snapshot.tombstones,
    deleteTombstoneIds: [],
  };

  // Xóa tombstone nếu record được restore (deletedAt = null), trong cùng write boundary.
  for (const storeName of ["calendars", "events", "tasks", "activities"] as const) {
    const payloads = snapshot[storeName] as Array<{ id: string; deletedAt: number | null }>;
    for (const p of payloads ?? []) {
      if (p.deletedAt === null) {
        changes.deleteTombstoneIds.push(`${storeName}:${p.id}`);
      }
    }
  }

  // Đọc metadata Google/PIN trước; mọi ghi payload/tombstone bên dưới đi vào một transaction.
  for (const entity of snapshot.calendars as CalendarEntity[]) {
    const existing = await repository.get("calendars", entity.id);
    changes.entities.push({ store: "calendars", entity: rehydrateCalendar(entity, existing) });
  }
  for (const entity of snapshot.events as EventEntity[]) {
    const existing = await repository.get("events", entity.id);
    changes.entities.push({ store: "events", entity: rehydrateEvent(entity, existing) });
  }
  for (const entity of snapshot.tasks as TaskEntity[]) {
    const existing = await repository.get("tasks", entity.id);
    changes.entities.push({ store: "tasks", entity: rehydrateTask(entity, existing) });
  }
  for (const entity of snapshot.activities as ActivityEntity[]) {
    changes.entities.push({ store: "activities", entity });
  }
  for (const entity of snapshot.settings as SettingsEntity[]) {
    const existing = await repository.get("settings", entity.id);
    changes.entities.push({ store: "settings", entity: rehydrateSettings(entity, existing) });
  }

  await repository.applySyncChanges(changes);
}

export async function syncDrive(
  repository: Repository,
  token: GoogleAccessToken,
  options?: { maxRetries?: number }
): Promise<{ local: SyncSnapshot; remote: SyncSnapshot | null; merged: SyncSnapshot }> {
  const maxRetries = options?.maxRetries ?? 3;

  // 1. Tạo snapshot local từ Repository (sanitize)
  const localSnapshot = await createSyncSnapshot(repository);

  // 2. Pull remote snapshot (có validate). Không dùng syncedAt để quyết định remote có đổi.
  let remoteSnapshot: SyncSnapshot | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    try {
      const { file } = await findAppDataFile(token, SNAPSHOT_FILENAME);
      if (file) {
        const content = await downloadSnapshot(token, file.id);
        remoteSnapshot = validateSnapshot(JSON.parse(content));
      }
      break;
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  if (lastError && remoteSnapshot === null) {
    throw lastError;
  }

  // 3. Merge local + remote (pure function)
  const mergedSnapshot = mergeSnapshots(localSnapshot, remoteSnapshot ?? EMPTY_SNAPSHOT);

  // 4. Ghi merged vào Repository (payloads + tombstones, rehydrate metadata Google)
  await applyMergedSnapshot(repository, mergedSnapshot);

  // 5. Luôn pull lại remote trước khi push cuối
  const remoteAgain: SyncSnapshot | null = await (async () => {
    try {
      const { file } = await findAppDataFile(token, SNAPSHOT_FILENAME);
      if (file) {
        const content = await downloadSnapshot(token, file.id);
        return validateSnapshot(JSON.parse(content));
      }
    } catch {
      // Bỏ qua lỗi pull lại, tiếp tục push với mergedSnapshot hiện tại
    }
    return null;
  })();

  if (remoteAgain) {
    // Remote đã đổi: lấy local mới từ repo, merge lại với remoteAgain
    const localAgain = await createSyncSnapshot(repository);
    const mergedSnapshot2 = mergeSnapshots(localAgain, remoteAgain);
    await applyMergedSnapshot(repository, mergedSnapshot2);
  }

  // 6. Push snapshot cuối (multipart, không upload snapshot cũ)
  const finalSnapshot = await createSyncSnapshot(repository);
  const { file: existingFile } = await findAppDataFile(token, SNAPSHOT_FILENAME);
  await uploadSnapshot(token, SNAPSHOT_FILENAME, JSON.stringify(finalSnapshot), existingFile?.id);

  return { local: localSnapshot, remote: remoteSnapshot, merged: finalSnapshot };
}

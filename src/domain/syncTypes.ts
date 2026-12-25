import type {
  ActivityEntity,
  CalendarEntity,
  EventEntity,
  SettingsEntity,
  TaskEntity,
  TombstoneEntity,
} from "./entities";

export const SYNC_SNAPSHOT_VERSION = 1;

/** Các field bị loại khi xuất ra Drive sync snapshot (không đưa lên Drive). */
export type SanitizedCalendar = Omit<CalendarEntity, "accountEmail" | "googleCalendarId">;
export type SanitizedEvent = Omit<
  EventEntity,
  "googleEventId" | "googleCalendarId" | "googleEtag" | "googleUpdatedAt"
>;
export type SanitizedTask = Omit<
  TaskEntity,
  "googleAccountEmail" | "googleTaskListId" | "googleTaskId" | "googleEtag" | "googleUpdatedAt"
>;
export type SanitizedSettings = Omit<
  SettingsEntity,
  "pinSalt" | "pinHash" | "linkedAccounts" | "defaultAccountEmail"
>;

/**
 * Định dạng snapshot riêng cho Drive sync.
 * Chỉ chứa dữ liệu nghiệp vụ cần đồng bộ.
 * Không chứa PIN, token, Google account metadata hoặc Google linkage fields.
 */
export type SyncSnapshot = {
  version: typeof SYNC_SNAPSHOT_VERSION;
  syncedAt: number;
  calendars: SanitizedCalendar[];
  events: SanitizedEvent[];
  tasks: SanitizedTask[];
  activities: ActivityEntity[];
  settings: SanitizedSettings[];
  tombstones: TombstoneEntity[];
};

export type EmptySnapshot = SyncSnapshot;
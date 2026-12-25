export type EntityStoreName =
  | "calendars"
  | "events"
  | "tasks"
  | "activities"
  | "settings"
  | "googleAccounts"
  | "tombstones";

export type TombstoneStoreName = "calendars" | "events" | "tasks" | "activities";

export type BaseEntity = {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export type TombstoneEntity = {
  id: string;
  storeName: TombstoneStoreName;
  recordId: string;
  deletedAt: number;
  createdAt: number;
  updatedAt: number;
};

export type CalendarEntity = BaseEntity & {
  name: string;
  description: string;
  tone: "blue" | "green" | "coral" | "amber" | "pink" | "teal";
  hidden: boolean;
  accountEmail: string | null;
  googleCalendarId?: string | null;
  defaultReminders: number[];
};

export type EventEntity = BaseEntity & {
  calendarId: string;
  title: string;
  date: string;
  endDate: string;
  allDay: boolean;
  start: number;
  end: number;
  note: string;
  location: string | null;
  busy: "busy" | "free";
  recurrence: string[];
  reminders: number[];
  googleEventId?: string | null;
  googleCalendarId?: string | null;
  googleEtag?: string | null;
  googleUpdatedAt?: number | null;
  /** Bằng `deletedAt` khi Event vào Thùng rác do xóa Calendar (không được xóa bên Google). */
  deletedWithCalendarAt?: number | null;
};

export type TaskEntity = BaseEntity & {
  title: string;
  note: string;
  color: "blue" | "green" | "coral" | "amber" | "pink" | "teal" | null;
  parentId: string | null;
  dueDate: string | null;
  dueTime: number | null;
  done: boolean;
  completedAt: number | null;
  important: boolean;
  urgent: boolean;
  googleAccountEmail?: string | null;
  googleTaskListId?: string | null;
  googleTaskId?: string | null;
  googleEtag?: string | null;
  googleUpdatedAt?: number | null;
};

export type ActivityEntity = BaseEntity & {
  title: string;
  kind: "point" | "range";
  date: string;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
  note: string;
  status: "in_progress" | "completed" | "cancelled" | null;
};

export type SettingsEntity = BaseEntity & {
  defaultView: "day" | "week" | "month" | "year" | "schedule";
  weekStart: 0 | 1;
  showWeekend: boolean;
  use24h: boolean;
  showTaskLayer: boolean;
  theme: "light" | "dark" | "system";
  defaultEventReminderMin: number | null;
  defaultAllDayReminderTime: string;
  defaultAccountEmail: string;
  linkedAccounts: { email: string; name: string; syncedAt: number }[];
  pinSalt: string | null;
  pinHash: string | null;
};

export type GoogleAccountEntity = BaseEntity & {
  email: string;
  displayName: string;
  providerAccountId: string | null;
  lastAuthorizedAt: number | null;
  lastSyncAt?: number | null;
  defaultCalendarId?: string | null;
  defaultTaskListId?: string | null;
  syncError?: string | null;
};

export type EntityByStore = {
  calendars: CalendarEntity;
  events: EventEntity;
  tasks: TaskEntity;
  activities: ActivityEntity;
  settings: SettingsEntity;
  googleAccounts: GoogleAccountEntity;
  tombstones: TombstoneEntity;
};

export type StoreEntity<K extends EntityStoreName> = EntityByStore[K];

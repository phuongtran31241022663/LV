import type { CalendarEntity, EventEntity, GoogleAccountEntity, TaskEntity } from "../domain/entities";
import type { Repository } from "../data/Repository";
import type { GoogleAccessToken } from "./googleAuth";
import { googleFetch } from "./googleAuth";
import { getTaskStatus, type Task } from "./tasks";
import { dateOfRecurrenceValue, parseRRULE } from "./rrule";

const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh";
const DEFAULT_WINDOW_BEFORE_DAYS = 30;
const DEFAULT_WINDOW_AFTER_DAYS = 365;

const CALENDAR_API_BASE = import.meta.env.VITE_GOOGLE_CALENDAR_API_BASE_URL?.trim() || "https://www.googleapis.com/calendar/v3";
const TASKS_API_BASE = import.meta.env.VITE_GOOGLE_TASKS_API_BASE_URL?.trim() || "https://tasks.googleapis.com/tasks/v1";

type GoogleCalendarResource = {
  id: string;
  summary?: string;
  description?: string;
  backgroundColor?: string;
  primary?: boolean;
  deleted?: boolean;
  defaultReminders?: Array<{ method?: string; minutes?: number }>;
};

type GoogleCalendarEvent = {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: "confirmed" | "tentative" | "cancelled";
  transparency?: "opaque" | "transparent";
  recurrence?: string[];
  /** Set on an instance (changed or cancelled) of a recurring Event: the master's id and the instance's original start. */
  recurringEventId?: string;
  originalStartTime?: { date?: string; dateTime?: string; timeZone?: string };
  etag?: string;
  updated?: string;
  eventType?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string; timeZone?: string };
  reminders?: { useDefault?: boolean; overrides?: Array<{ method?: string; minutes?: number }> };
  /** Không phải trường của Google: mốc nhắc mặc định của Calendar chứa Event, gắn vào khi kéo. */
  calendarDefaults?: number[];
};

const reminderMinutes = (items: Array<{ method?: string; minutes?: number }> = []) =>
  // Google cho phép cùng một mốc ở cả popup lẫn email; trên máy chỉ giữ một.
  Array.from(new Set(items.map((item) => item.minutes)))
    .filter((minutes): minutes is number => minutes !== undefined && Number.isInteger(minutes) && minutes >= 0 && minutes <= 40320)
    .slice(0, 5);

/** Mốc nhắc người dùng thấy: Event `useDefault` thì theo mặc định của Calendar (chỉ áp cho Event có giờ). */
function effectiveReminders(remote: GoogleCalendarEvent): number[] {
  if (!remote.reminders?.useDefault) return reminderMinutes(remote.reminders?.overrides);
  return remote.start?.date ? [] : (remote.calendarDefaults ?? []);
}

type GoogleTaskList = { id: string; title?: string; updated?: string };

type GoogleTaskResource = {
  id: string;
  title?: string;
  notes?: string;
  status?: "needsAction" | "completed";
  due?: string;
  completed?: string;
  deleted?: boolean;
  hidden?: boolean;
  parent?: string;
  etag?: string;
  updated?: string;
};

type Page<T> = { items?: T[]; nextPageToken?: string };

export type GoogleSyncResult = {
  calendarsPulled: number;
  eventsPulled: number;
  eventsPushed: number;
  tasksPulled: number;
  tasksPushed: number;
  deletedLocally: number;
  /** Items that could not be synced this time (they are retried by the next sync). */
  failed: number;
  failures: string[];
};

export type GoogleSyncOptions = {
  repository: Repository;
  token: GoogleAccessToken;
  account: GoogleAccountEntity;
  now?: number;
};

function apiUrl(base: string, path: string, params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  const query = search.toString();
  return `${base}${path}${query ? `?${query}` : ""}`;
}

async function getAllPages<T>(
  token: GoogleAccessToken,
  base: string,
  path: string,
  params: Record<string, string | undefined>,
): Promise<T[]> {
  const result: T[] = [];
  let pageToken: string | undefined;
  do {
    const page = await googleFetch<Page<T>>(token, apiUrl(base, path, { ...params, pageToken }));
    result.push(...(page.items ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return result;
}

/**
 * Last-write-wins between a local row and its Google copy.
 * `updatedAt` is the local change time (for a deleted row, the time of the deletion);
 * `googleUpdatedAt` is the Google `updated` stamp seen at the last sync.
 */
function conflictWinner(local: { updatedAt: number; googleUpdatedAt?: number | null }, remoteUpdated: number): "local" | "remote" {
  const lastSynced = local.googleUpdatedAt ?? remoteUpdated;
  if (local.updatedAt <= lastSynced + 1000) return "remote"; // nothing unsynced locally
  if (remoteUpdated <= lastSynced) return "local"; // only local changed
  return local.updatedAt >= remoteUpdated ? "local" : "remote"; // both changed: newer write wins
}

/** Google answers 404 or 410 when the resource is already gone; either way the delete has done its job. */
function isAlreadyGone(reason: unknown): boolean {
  const status = (reason as { status?: number }).status;
  return status === 404 || status === 410;
}

function addDaysKey(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function dateWindow(now: number): { timeMin: string; timeMax: string } {
  const from = new Date(now - DEFAULT_WINDOW_BEFORE_DAYS * 86_400_000).toISOString();
  const to = new Date(now + DEFAULT_WINDOW_AFTER_DAYS * 86_400_000).toISOString();
  return { timeMin: from, timeMax: to };
}

function dateTimeParts(value: string): { date: string; minutes: number } {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VIETNAM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function googleDateTime(date: string, minutes: number): string {
  const safeMinutes = Math.max(0, minutes);
  const normalizedDate = safeMinutes >= 1440 ? addDaysKey(date, Math.floor(safeMinutes / 1440)) : date;
  const withinDay = safeMinutes % 1440;
  return `${normalizedDate}T${String(Math.floor(withinDay / 60)).padStart(2, "0")}:${String(withinDay % 60).padStart(2, "0")}:00+07:00`;
}

function taskDueDate(value: string | undefined): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return null;
}

function toneForGoogleCalendar(calendar: GoogleCalendarResource): CalendarEntity["tone"] {
  const color = calendar.backgroundColor?.toLowerCase();
  if (!color) return "blue";
  if (["#0b8043", "#16a765", "#33b679"].includes(color)) return "green";
  if (["#f4511e", "#e67c73"].includes(color)) return "coral";
  if (["#f6bf26", "#fbbc04"].includes(color)) return "amber";
  if (["#d50000", "#db4437"].includes(color)) return "pink";
  if (["#039be5", "#3f51b5"].includes(color)) return "teal";
  return "blue";
}

function localCalendarId(email: string, googleCalendarId: string): string {
  return `google-calendar:${encodeURIComponent(email)}:${encodeURIComponent(googleCalendarId)}`;
}

function localEventId(email: string, googleCalendarId: string, googleEventId: string): string {
  return `google-event:${encodeURIComponent(email)}:${encodeURIComponent(googleCalendarId)}:${encodeURIComponent(googleEventId)}`;
}

function localTaskId(email: string, taskListId: string, taskId: string): string {
  return `google-task:${encodeURIComponent(email)}:${encodeURIComponent(taskListId)}:${encodeURIComponent(taskId)}`;
}

function remoteEventToEntity(
  remote: GoogleCalendarEvent,
  calendar: CalendarEntity,
  email: string,
  existing: EventEntity | undefined,
  now: number,
): EventEntity | null {
  if (!remote.start || !remote.end || !remote.id) return null;
  const remoteUpdated = remote.updated ? Date.parse(remote.updated) : now;
  const allDay = Boolean(remote.start.date && remote.end.date);
  const startDate = remote.start.date ?? (remote.start.dateTime ? dateTimeParts(remote.start.dateTime).date : null);
  const endDate = allDay
    ? remote.end.date
      ? addDaysKey(remote.end.date, -1)
      : startDate
    : remote.end.dateTime
      ? dateTimeParts(remote.end.dateTime).date
      : startDate;
  if (!startDate || !endDate) return null;
  const startMinutes = allDay ? 0 : dateTimeParts(remote.start.dateTime!).minutes;
  const endMinutes = allDay ? 1440 : dateTimeParts(remote.end.dateTime!).minutes;
  const reminders = effectiveReminders(remote);
  return {
    id: existing?.id ?? localEventId(email, calendar.googleCalendarId ?? "", remote.id),
    title: remote.summary?.trim() || "(Không có tiêu đề)",
    date: startDate,
    endDate: endDate ?? startDate,
    allDay,
    start: startMinutes,
    end: endMinutes,
    calendarId: calendar.id,
    note: remote.description ?? "",
    location: remote.location ?? null,
    busy: remote.transparency === "transparent" ? "free" : "busy",
    recurrence: remote.recurrence ?? [],
    reminders,
    createdAt: existing?.createdAt ?? remoteUpdated,
    updatedAt: remoteUpdated,
    deletedAt: null,
    googleEventId: remote.id,
    googleCalendarId: calendar.googleCalendarId ?? null,
    googleEtag: remote.etag ?? existing?.googleEtag ?? null,
    googleUpdatedAt: remoteUpdated,
  };
}

/** Date (YYYY-MM-DD, Vietnam time) of the instance that a changed/cancelled instance replaces. */
function originalInstanceDate(remote: GoogleCalendarEvent): string | null {
  const original = remote.originalStartTime;
  if (!original) return null;
  return original.date ?? (original.dateTime ? dateTimeParts(original.dateTime).date : null);
}

/** Dates of the instances of `master` that were edited on their own (their Event ids are `<masterId>_<original start>`). */
function modifiedInstanceDates(master: EventEntity, all: EventEntity[]): Set<string> {
  const dates = new Set<string>();
  if (!master.googleEventId) return dates;
  const prefix = `${master.googleEventId}_`;
  for (const event of all) {
    if (event.deletedAt !== null || !event.googleEventId?.startsWith(prefix)) continue;
    const date = dateOfRecurrenceValue(event.googleEventId.slice(prefix.length));
    if (date) dates.add(date);
  }
  return dates;
}

/** Local RDATE/EXDATE lines (YYYY-MM-DD) -> the forms Google accepts; `skip` drops EXDATEs that would cancel an edited instance. */
function googleRecurrence(event: EventEntity, skip: Set<string>): string[] {
  const time = `${String(Math.floor(event.start / 60) % 24).padStart(2, "0")}${String(event.start % 60).padStart(2, "0")}00`;
  const lines: string[] = [];
  for (const line of event.recurrence) {
    const match = /^(EXDATE|RDATE):(.+)$/i.exec(line);
    const dates = match?.[2].split(",").map((value) => value.trim());
    if (!match || !dates || !dates.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))) {
      lines.push(line); // RRULE, or already in Google's form
      continue;
    }
    const key = match[1].toUpperCase();
    const kept = key === "EXDATE" ? dates.filter((value) => !skip.has(value)) : dates;
    if (kept.length === 0) continue;
    const compact = kept.map((value) => value.replace(/-/g, ""));
    lines.push(
      event.allDay
        ? `${key};VALUE=DATE:${compact.join(",")}`
        : `${key};TZID=${VIETNAM_TIME_ZONE}:${compact.map((value) => `${value}T${time}`).join(",")}`,
    );
  }
  return lines;
}

/** `remote` chứa quy tắc lặp mà app không đọc được: không đụng vào, kẻo ghi đè mất bên Google. */
function hasUnreadableRule(remote: GoogleCalendarEvent): boolean {
  const start = remote.start?.date ?? (remote.start?.dateTime ? dateTimeParts(remote.start.dateTime).date : null);
  return (remote.recurrence ?? []).some(
    (line) => line.toUpperCase().startsWith("RRULE:") && (start === null || parseRRULE(line, start) === null),
  );
}

function eventPayload(event: EventEntity, allEvents: EventEntity[], remote?: GoogleCalendarEvent): Record<string, unknown> {
  // PATCH giữ nguyên trường không gửi, nên xóa ghi chú/địa điểm phải gửi chuỗi rỗng.
  const empty = event.googleEventId ? "" : undefined;
  const payload: Record<string, unknown> = {
    summary: event.title,
    description: event.note || empty,
    location: event.location ?? empty,
    transparency: event.busy === "free" ? "transparent" : "opaque",
  };
  if (event.allDay) {
    payload.start = { date: event.date };
    payload.end = { date: addDaysKey(event.endDate, 1) };
  } else {
    payload.start = { dateTime: googleDateTime(event.date, event.start), timeZone: VIETNAM_TIME_ZONE };
    payload.end = { dateTime: googleDateTime(event.endDate, event.end), timeZone: VIETNAM_TIME_ZONE };
  }
  if (!remote || !hasUnreadableRule(remote)) {
    if (event.recurrence.length > 0) payload.recurrence = googleRecurrence(event, modifiedInstanceDates(event, allEvents));
    else if (remote?.recurrence?.length) payload.recurrence = []; // người dùng đã bỏ lặp
  }
  // Đang dùng nhắc mặc định mà người dùng không đổi thì không gửi, để Google giữ nguyên.
  const sorted = (list: number[]) => [...list].sort((a, b) => a - b).join(",");
  if (!remote?.reminders?.useDefault || sorted(event.reminders) !== sorted(effectiveReminders(remote))) {
    payload.reminders = {
      useDefault: false,
      overrides: event.reminders.slice(0, 5).map((minutes) => ({ method: "popup", minutes })),
    };
  }
  return payload;
}

function remoteTaskToEntity(
  remote: GoogleTaskResource,
  taskListId: string,
  email: string,
  existing: TaskEntity | undefined,
  parentId: string | null,
  now: number,
): TaskEntity {
  const remoteUpdated = remote.updated ? Date.parse(remote.updated) : now;
  const done = remote.status === "completed";
  return {
    id: existing?.id ?? localTaskId(email, taskListId, remote.id),
    title: remote.title?.trim() || "(Không có tiêu đề)",
    note: remote.notes ?? "",
    color: existing?.color ?? "blue",
    parentId,
    dueDate: taskDueDate(remote.due),
    dueTime: existing?.dueTime ?? null,
    done,
    completedAt: done ? (existing?.completedAt ?? (remote.completed ? Date.parse(remote.completed) : remoteUpdated)) : null,
    important: existing?.important ?? false,
    urgent: existing?.urgent ?? false,
    createdAt: existing?.createdAt ?? remoteUpdated,
    updatedAt: remoteUpdated,
    deletedAt: null,
    googleAccountEmail: email,
    googleTaskListId: taskListId,
    googleTaskId: remote.id,
    googleEtag: remote.etag ?? existing?.googleEtag ?? null,
    googleUpdatedAt: remoteUpdated,
  };
}

function taskPayload(task: TaskEntity, now: number): Record<string, unknown> {
  const status = task.done || getTaskStatus(task, now) === "overdue" ? "completed" : "needsAction";
  return {
    title: task.title,
    notes: task.note || undefined,
    status,
    due: task.dueDate ? `${task.dueDate}T00:00:00.000Z` : undefined,
  };
}

async function pushEvent(
  token: GoogleAccessToken,
  calendarId: string,
  event: EventEntity,
  allEvents: EventEntity[],
  remote?: GoogleCalendarEvent,
): Promise<GoogleCalendarEvent> {
  const path = `/calendars/${encodeURIComponent(calendarId)}/events`;
  if (event.googleEventId) {
    return googleFetch<GoogleCalendarEvent>(
      token,
      `${CALENDAR_API_BASE}${path}/${encodeURIComponent(event.googleEventId)}`,
      {
        method: "PATCH",
        headers: event.googleEtag ? { "If-Match": event.googleEtag } : undefined,
        body: JSON.stringify(eventPayload(event, allEvents, remote)),
      },
    );
  }
  return googleFetch<GoogleCalendarEvent>(token, `${CALENDAR_API_BASE}${path}`, {
    method: "POST",
    body: JSON.stringify(eventPayload(event, allEvents, remote)),
  });
}

async function pushTask(
  token: GoogleAccessToken,
  taskListId: string,
  task: TaskEntity,
  parentGoogleId: string | undefined,
  now: number,
): Promise<GoogleTaskResource> {
  const path = `/lists/${encodeURIComponent(taskListId)}/tasks`;
  if (task.googleTaskId) {
    return googleFetch<GoogleTaskResource>(
      token,
      `${TASKS_API_BASE}${path}/${encodeURIComponent(task.googleTaskId)}`,
      {
        method: "PATCH",
        headers: task.googleEtag ? { "If-Match": task.googleEtag } : undefined,
        body: JSON.stringify(taskPayload(task, now)),
      },
    );
  }
  const url = parentGoogleId ? `${TASKS_API_BASE}${path}?parent=${encodeURIComponent(parentGoogleId)}` : `${TASKS_API_BASE}${path}`;
  return googleFetch<GoogleTaskResource>(token, url, {
    method: "POST",
    body: JSON.stringify(taskPayload(task, now)),
  });
}

export async function syncGoogleAccount(options: GoogleSyncOptions): Promise<GoogleSyncResult> {
  const { repository, token, account } = options;
  const now = options.now ?? Date.now();
  const result: GoogleSyncResult = {
    calendarsPulled: 0,
    eventsPulled: 0,
    eventsPushed: 0,
    tasksPulled: 0,
    tasksPushed: 0,
    deletedLocally: 0,
    failed: 0,
    failures: [],
  };
  // One bad item (read-only calendar, stale etag, ...) must not stop the rest of the sync.
  const guard = async (label: string, work: () => Promise<void>) => {
    try {
      await work();
    } catch (reason) {
      if ((reason as { status?: number }).status === 401) throw reason;
      result.failed += 1;
      result.failures.push(`${label}: ${reason instanceof Error ? reason.message : "lỗi không rõ"}`);
    }
  };

  const localCalendars = (await repository.list("calendars", { includeDeleted: true })) as CalendarEntity[];
  const localEvents = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
  const localTasks = (await repository.list("tasks", { includeDeleted: true })) as TaskEntity[];
  const remoteCalendars = (await getAllPages<GoogleCalendarResource>(token, CALENDAR_API_BASE, "/users/me/calendarList", {})).filter(
    (calendar) => !calendar.deleted && calendar.id,
  );
  const calendarMap = new Map<string, CalendarEntity>();
  // Calendar người dùng đã xóa trên máy này: không kéo lại, không xóa gì bên Google (FR-CAL-009).
  const deletedCalendarAt = new Map(
    localCalendars.flatMap((calendar) => (calendar.deletedAt !== null ? [[calendar.id, calendar.deletedAt] as const] : [])),
  );

  for (const remote of remoteCalendars) {
    const existing = localCalendars.find(
      (calendar) => calendar.accountEmail === account.email && calendar.googleCalendarId === remote.id,
    ) ?? (remote.primary
      ? localCalendars.find((calendar) => calendar.accountEmail === account.email && !calendar.googleCalendarId && calendar.deletedAt === null)
      : undefined);
    if (existing && existing.deletedAt !== null) continue;
    const next: CalendarEntity = {
      id: existing?.id ?? localCalendarId(account.email, remote.id),
      name: remote.primary ? "Chưa phân loại" : remote.summary?.trim() || "Lịch Google",
      description: remote.description ?? "",
      tone: toneForGoogleCalendar(remote),
      hidden: existing?.hidden ?? false,
      accountEmail: account.email,
      googleCalendarId: remote.id,
      defaultReminders: existing?.defaultReminders ?? [],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
    };
    // Không đổi gì thì giữ mốc cũ: nếu không, Drive sync sẽ coi bản này mới hơn lần xóa ở thiết bị khác.
    const synced = ["name", "description", "tone", "accountEmail", "googleCalendarId"] as const;
    if (existing && synced.every((key) => existing[key] === next[key])) next.updatedAt = existing.updatedAt;
    await repository.put("calendars", next);
    calendarMap.set(remote.id, next);
    result.calendarsPulled += 1;
  }

  const window = dateWindow(now);
  const remoteById = new Map<string, GoogleCalendarEvent>();
  const defaultsByCalendar = new Map(remoteCalendars.map((item) => [item.id, reminderMinutes(item.defaultReminders)]));
  for (const [remoteCalendarId, localCalendar] of calendarMap) {
    const remoteEvents = await getAllPages<GoogleCalendarEvent>(token, CALENDAR_API_BASE, `/calendars/${encodeURIComponent(remoteCalendarId)}/events`, {
      timeMin: window.timeMin,
      timeMax: window.timeMax,
      showDeleted: "true",
      singleEvents: "false",
      maxResults: "2500",
    });
    // Changed or cancelled instances of a recurring Event hide the matching occurrence of their master.
    const replacedDates = new Map<string, Set<string>>();
    for (const instance of remoteEvents) {
      const date = instance.recurringEventId ? originalInstanceDate(instance) : null;
      if (!instance.recurringEventId || !date) continue;
      const dates = replacedDates.get(instance.recurringEventId) ?? new Set<string>();
      dates.add(date);
      replacedDates.set(instance.recurringEventId, dates);
    }
    for (const remote of remoteEvents) {
      remote.calendarDefaults = defaultsByCalendar.get(remoteCalendarId);
      remoteById.set(remote.id, remote);
      const existing = localEvents.find(
        (event) => event.googleCalendarId === remoteCalendarId && event.googleEventId === remote.id,
      );
      if (remote.status === "cancelled") {
        if (existing && existing.deletedAt === null) {
          await repository.softDelete("events", existing.id, now);
          result.deletedLocally += 1;
        }
        continue;
      }
      const remoteUpdated = remote.updated ? Date.parse(remote.updated) : now;
      if (existing && conflictWinner(existing, remoteUpdated) === "local") {
        // A local deletion that wins is sent to Google by the delete step below; never push it back as an edit.
        if (existing.deletedAt !== null) continue;
        await guard(`Sự kiện "${existing.title}"`, async () => {
          const pushed = await pushEvent(token, remoteCalendarId, existing, localEvents, remote);
          const pushedAt = pushed.updated ? Date.parse(pushed.updated) : now;
          await repository.put("events", {
            ...existing,
            googleEventId: pushed.id,
            googleCalendarId: remoteCalendarId,
            googleEtag: pushed.etag ?? existing.googleEtag ?? null,
            googleUpdatedAt: pushedAt,
            updatedAt: pushedAt,
            deletedAt: null,
          });
          result.eventsPushed += 1;
        });
        continue;
      }
      const next = remoteEventToEntity(remote, localCalendar, account.email, existing, now);
      const hidden = replacedDates.get(remote.id);
      if (next && hidden?.size && next.recurrence.length > 0) next.recurrence = [...next.recurrence, `EXDATE:${[...hidden].sort().join(",")}`];
      if (next) {
        await repository.put("events", next);
        result.eventsPulled += 1;
      }
    }
  }

  // New or edited local Events in a linked Calendar are sent after the pull.
  const refreshedEvents = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
  for (const event of refreshedEvents) {
    if (event.deletedAt !== null) {
      // Vào Thùng rác cùng lúc với Calendar (kể cả dữ liệu xóa trước bản sửa này) thì không xóa bên Google.
      const goneWithCalendar =
        event.deletedWithCalendarAt === event.deletedAt || deletedCalendarAt.get(event.calendarId) === event.deletedAt;
      if (!goneWithCalendar && event.googleEventId && event.googleCalendarId && event.googleUpdatedAt) {
        const [deleteCalendarId, deleteEventId] = [event.googleCalendarId, event.googleEventId];
        await guard(`Xóa sự kiện "${event.title}"`, async () => {
          try {
            await googleFetch<void>(
              token,
              `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(deleteCalendarId)}/events/${encodeURIComponent(deleteEventId)}`,
              { method: "DELETE", headers: event.googleEtag ? { "If-Match": event.googleEtag } : undefined },
            );
          } catch (reason) {
            if (!isAlreadyGone(reason)) throw reason;
          }
          // Drop the Google link so the next sync does not send the same DELETE again.
          await repository.put("events", { ...event, googleEventId: null, googleEtag: null, googleUpdatedAt: null });
        });
      }
      continue;
    }
    const calendar = calendarMap.get(event.googleCalendarId ?? "")
      ?? localCalendars.find((item) => item.id === event.calendarId && item.accountEmail === account.email && item.googleCalendarId && item.deletedAt === null);
    if (!calendar) continue;
    const eventForPush = event.googleCalendarId === calendar.googleCalendarId
      ? event
      : { ...event, googleCalendarId: calendar.googleCalendarId };
    if (!eventForPush.googleEventId || eventForPush.updatedAt > (eventForPush.googleUpdatedAt ?? 0) + 1000) {
      await guard(`Sự kiện "${event.title}"`, async () => {
        const pushed = await pushEvent(token, calendar.googleCalendarId!, eventForPush, refreshedEvents, remoteById.get(eventForPush.googleEventId ?? ""));
        const pushedAt = pushed.updated ? Date.parse(pushed.updated) : now;
        await repository.put("events", {
          ...eventForPush,
          googleEventId: pushed.id,
          googleCalendarId: calendar.googleCalendarId,
          googleEtag: pushed.etag ?? event.googleEtag ?? null,
          googleUpdatedAt: pushedAt,
          updatedAt: pushedAt,
        });
        result.eventsPushed += 1;
      });
    }
  }

  const taskLists = await getAllPages<GoogleTaskList>(token, TASKS_API_BASE, "/users/@me/lists", { maxResults: "100" });
  const taskListId = account.defaultTaskListId && taskLists.some((list) => list.id === account.defaultTaskListId)
    ? account.defaultTaskListId
    : taskLists[0]?.id;
  if (!taskListId) throw new Error("Tài khoản Google chưa có danh sách Tasks để đồng bộ.");
  const remoteTasks = await getAllPages<GoogleTaskResource>(token, TASKS_API_BASE, `/lists/${encodeURIComponent(taskListId)}/tasks`, {
    showCompleted: "true",
    showDeleted: "true",
    showHidden: "true",
    maxResults: "100",
  });
  const localTaskByGoogleId = new Map(
    localTasks
      .filter((task) => task.googleAccountEmail === account.email && task.googleTaskListId === taskListId && task.googleTaskId)
      .map((task) => [task.googleTaskId!, task]),
  );
  const remoteToLocalId = new Map<string, string>();
  const orderedRemoteTasks = [...remoteTasks].sort((a, b) => Number(Boolean(a.parent)) - Number(Boolean(b.parent)));
  for (const remote of orderedRemoteTasks) {
    const existing = localTaskByGoogleId.get(remote.id);
    if (remote.deleted) {
      if (existing && existing.deletedAt === null) {
        await repository.softDelete("tasks", existing.id, now);
        result.deletedLocally += 1;
      }
      continue;
    }
    const parentId = remote.parent ? (remoteToLocalId.get(remote.parent) ?? null) : null;
    const remoteUpdated = remote.updated ? Date.parse(remote.updated) : now;
    if (existing && conflictWinner(existing, remoteUpdated) === "local") {
      if (existing.deletedAt !== null) continue;
      remoteToLocalId.set(remote.id, existing.id);
      await guard(`Công việc "${existing.title}"`, async () => {
        const pushed = await pushTask(token, taskListId, existing, existing.parentId ? undefined : undefined, now);
        await repository.put("tasks", {
          ...existing,
          googleTaskId: pushed.id,
          googleTaskListId: taskListId,
          googleEtag: pushed.etag ?? existing.googleEtag ?? null,
          googleUpdatedAt: pushed.updated ? Date.parse(pushed.updated) : now,
          updatedAt: pushed.updated ? Date.parse(pushed.updated) : now,
          deletedAt: null,
        });
        result.tasksPushed += 1;
      });
      continue;
    }
    const next = remoteTaskToEntity(remote, taskListId, account.email, existing, parentId, now);
    await repository.put("tasks", next);
    remoteToLocalId.set(remote.id, next.id);
    result.tasksPulled += 1;
  }

  const refreshedTasks = (await repository.list("tasks", { includeDeleted: true })) as TaskEntity[];
  const localGoogleTasks = refreshedTasks
    .filter((task) => task.googleAccountEmail === account.email && (task.googleTaskListId === taskListId || task.googleTaskListId === null));
  const localIdToGoogleId = new Map(
    refreshedTasks.filter((task) => task.googleAccountEmail === account.email && task.googleTaskId).map((task) => [task.id, task.googleTaskId!]),
  );
  for (const task of localGoogleTasks.sort((a, b) => Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)))) {
    if (task.deletedAt !== null) {
      if (task.googleTaskId) {
        const deleteTaskId = task.googleTaskId;
        await guard(`Xóa công việc "${task.title}"`, async () => {
          try {
            await googleFetch<void>(token, `${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(deleteTaskId)}`, { method: "DELETE" });
          } catch (reason) {
            if (!isAlreadyGone(reason)) throw reason;
          }
          await repository.put("tasks", { ...task, googleTaskId: null, googleEtag: null, googleUpdatedAt: null });
        });
      }
      continue;
    }
    const parentGoogleId = task.parentId ? localIdToGoogleId.get(task.parentId) : undefined;
    if (task.googleTaskId && task.updatedAt <= (task.googleUpdatedAt ?? 0) + 1000) {
      localIdToGoogleId.set(task.id, task.googleTaskId);
      continue;
    }
    await guard(`Công việc "${task.title}"`, async () => {
      const pushed = await pushTask(token, taskListId, { ...task, googleTaskListId: taskListId }, parentGoogleId, now);
      await repository.put("tasks", {
        ...task,
        googleTaskListId: taskListId,
        googleTaskId: pushed.id,
        googleEtag: pushed.etag ?? task.googleEtag ?? null,
        googleUpdatedAt: pushed.updated ? Date.parse(pushed.updated) : now,
        updatedAt: pushed.updated ? Date.parse(pushed.updated) : now,
      });
      localIdToGoogleId.set(task.id, pushed.id);
      result.tasksPushed += 1;
    });
  }

  await repository.put("googleAccounts", {
    ...account,
    lastAuthorizedAt: account.lastAuthorizedAt ?? now,
    lastSyncAt: now,
    defaultCalendarId: remoteCalendars.find((calendar) => calendar.primary)?.id ?? account.defaultCalendarId ?? null,
    defaultTaskListId: taskListId,
    syncError: result.failed > 0 ? `${result.failed} mục chưa đồng bộ được: ${result.failures[0]}` : null,
    updatedAt: now,
  });
  return result;
}

export function formatGoogleSyncResult(result: GoogleSyncResult): string {
  const pulled = result.calendarsPulled + result.eventsPulled + result.tasksPulled;
  const pushed = result.eventsPushed + result.tasksPushed;
  const base = `Đã đồng bộ Google: kéo ${pulled} mục, đẩy ${pushed} mục.`;
  return result.failed > 0 ? `${base} ${result.failed} mục lỗi, sẽ thử lại ở lần đồng bộ sau.` : base;
}

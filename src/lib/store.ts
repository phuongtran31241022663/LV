import { useCallback, useEffect, useMemo, useState } from "react";
import type { CalendarEntity, EventEntity } from "../domain/entities";
import { useRepository } from "../data/RepositoryProvider";
import type { CalEvent, CalendarGroup } from "./calendars";
import { parseRecurrenceLines, toRecurrenceLines } from "./rrule";
import { createQueue, tempId, upsertLocal, type StoreError } from "./sync";
import { errorMessage } from "./errors";
import { assertValid, validateCalendar, validateEvent } from "../domain/validation";
import { mergeEventEdit, planSeriesDelete, planSeriesSave, type SeriesScope } from "../domain/seriesEdit";
import { markTrashedWithCalendar, trashCalendar } from "../domain/calendarTrash";

export type TrashedEvent = CalEvent & { deletedAt: number };
export type EventInput = Omit<CalEvent, "id"> & { id?: string };
export type CalendarInput = Omit<CalendarGroup, "id"> & { id?: string };

const MAX_REMINDERS = 5;
const MAX_REMINDER_MIN = 40320;

/** Mốc nhắc: bỏ trùng, sắp tăng dần, đúng giới hạn của miền. */
export function normalizeReminders(list: number[] | undefined): number[] {
  return Array.from(new Set(list ?? []))
    .filter((m) => Number.isInteger(m) && m >= 0 && m <= MAX_REMINDER_MIN)
    .sort((a, b) => a - b)
    .slice(0, MAX_REMINDERS);
}

function calendarFromEntity(entity: CalendarEntity): CalendarGroup {
  return {
    id: entity.id,
    name: entity.name,
    tone: entity.tone,
    description: entity.description,
    accountEmail: entity.accountEmail ?? undefined,
    googleCalendarId: entity.googleCalendarId ?? null,
    defaultReminders: normalizeReminders(entity.defaultReminders),
    hidden: entity.hidden,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

function eventFromEntity(entity: EventEntity): CalEvent {
  const event: CalEvent = {
    id: entity.id,
    title: entity.title,
    date: entity.date,
    endDate: entity.endDate === entity.date ? undefined : entity.endDate,
    allDay: entity.allDay,
    start: entity.start,
    end: entity.end,
    calendarId: entity.calendarId,
    note: entity.note,
    location: entity.location ?? undefined,
    busy: entity.busy,
    reminders: normalizeReminders(entity.reminders),
    googleEventId: entity.googleEventId ?? null,
    googleCalendarId: entity.googleCalendarId ?? null,
    googleEtag: entity.googleEtag ?? null,
    googleUpdatedAt: entity.googleUpdatedAt ?? null,
    deletedWithCalendarAt: entity.deletedWithCalendarAt ?? null,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
  const rule = parseRecurrenceLines(entity.recurrence, entity.date);
  if (rule) event.recurrence = rule;
  return event;
}

export const DEFAULT_CALENDAR_ID = "calendar-default";
export const DEFAULT_CALENDAR_NAME = "Chưa phân loại";

function calendarToEntity(calendar: CalendarGroup, now: number, createdAt = now): CalendarEntity {
  return {
    id: calendar.id,
    name: calendar.name.trim(),
    description: calendar.description ?? "",
    tone: calendar.tone,
    accountEmail: calendar.accountEmail ?? null,
    googleCalendarId: calendar.googleCalendarId ?? null,
    defaultReminders: normalizeReminders(calendar.defaultReminders),
    hidden: calendar.hidden ?? false,
    createdAt,
    updatedAt: now,
    deletedAt: null,
  };
}

function eventToEntity(event: CalEvent, now: number, createdAt = now): EventEntity {
  const recurrence = event.recurrence ? toRecurrenceLines(event.recurrence, event.date) : [];
  return {
    id: event.id,
    title: event.title.trim(),
    date: event.date,
    endDate: event.endDate || event.date,
    allDay: event.allDay,
    start: event.allDay ? 0 : event.start,
    end: event.allDay ? 1440 : event.end,
    calendarId: event.calendarId,
    note: event.note ?? "",
    location: event.location?.trim() ? event.location.trim() : null,
    busy: event.busy ?? "busy",
    recurrence,
    reminders: normalizeReminders(event.reminders),
    googleEventId: event.googleEventId ?? null,
    googleCalendarId: event.googleCalendarId ?? null,
    googleEtag: event.googleEtag ?? null,
    googleUpdatedAt: event.googleUpdatedAt ?? null,
    deletedWithCalendarAt: event.deletedWithCalendarAt ?? null,
    createdAt,
    updatedAt: now,
    deletedAt: null,
  };
}

/** Store Calendar/Event local-first. Persistence is handled only by Repository. */
export function useCalendarStore() {
  const repository = useRepository();
  const [calendars, setCalendars] = useState<CalendarGroup[]>([]);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [trashEvents, setTrashEvents] = useState<TrashedEvent[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<StoreError | null>(null);
  const [enqueue] = useState(createQueue);

  const loadAll = useCallback(
    () =>
      enqueue(async () => {
        try {
          const [calendarRows, eventRows] = await Promise.all([
            repository.list("calendars"),
            repository.list("events", { includeDeleted: true }),
          ]);
          let calendarEntities = calendarRows as CalendarEntity[];
          if (calendarEntities.length === 0 && (await repository.list("calendars", { includeDeleted: true })).length === 0) {
            // First run: Events need a Calendar, so start with the default "Chưa phân loại" one.
            const now = Date.now();
            const fallback = calendarToEntity({ id: DEFAULT_CALENDAR_ID, name: DEFAULT_CALENDAR_NAME, tone: "blue" }, now);
            await repository.put("calendars", fallback);
            calendarEntities = [fallback];
          }
          setCalendars(calendarEntities.map(calendarFromEntity));
          const rows = eventRows as EventEntity[];
          setEvents(rows.filter((row) => row.deletedAt === null).map(eventFromEntity));
          setTrashEvents(
            rows
              .filter((row): row is EventEntity & { deletedAt: number } => row.deletedAt !== null)
              .map((row) => ({ ...eventFromEntity(row), deletedAt: row.deletedAt })),
          );
        } catch (reason) {
          setError({ message: errorMessage(reason, "Không tải được lịch cục bộ.") });
        } finally {
          setReady(true);
        }
      }),
    [enqueue, repository],
  );

  const fail = useCallback(
    (reason: unknown, fallback: string) => {
      setError({ message: errorMessage(reason, fallback) });
      void loadAll();
    },
    [loadAll],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const hidden = useMemo(() => calendars.filter((calendar) => calendar.hidden).map((calendar) => calendar.id), [calendars]);

  const saveCalendar = useCallback(
    (input: CalendarInput): CalendarGroup => {
      const now = Date.now();
      const existing = input.id ? calendars.find((calendar) => calendar.id === input.id) : undefined;
      const id = input.id ?? tempId();
      const next: CalendarGroup = {
        ...existing,
        ...input,
        id,
        name: input.name.trim(),
        description: input.description ?? existing?.description ?? "",
        hidden: input.hidden ?? existing?.hidden ?? false,
        defaultReminders: normalizeReminders(input.defaultReminders ?? existing?.defaultReminders),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      assertValid(validateCalendar(next));
      setCalendars((current) => upsertLocal(current, id, next));
      enqueue(async () => {
        try {
          await repository.put("calendars", calendarToEntity(next, now, next.createdAt ?? now));
        } catch (reason) {
          fail(reason, "Không lưu được lịch cục bộ.");
        }
      });
      return next;
    },
    [calendars, enqueue, fail, repository],
  );

  const toggleCalendar = useCallback(
    (id: string) => {
      const target = calendars.find((calendar) => calendar.id === id);
      if (!target) return;
      const next = { ...target, hidden: !target.hidden, updatedAt: Date.now() };
      setCalendars((current) => current.map((calendar) => (calendar.id === id ? next : calendar)));
      enqueue(async () => {
        try {
          await repository.put("calendars", calendarToEntity(next, next.updatedAt ?? Date.now(), next.createdAt ?? Date.now()));
        } catch (reason) {
          fail(reason, "Không đổi được trạng thái hiển thị của lịch.");
        }
      });
    },
    [calendars, enqueue, fail, repository],
  );

  const removeCalendar = useCallback(
    (id: string) => {
      const target = calendars.find((calendar) => calendar.id === id);
      if (!target) return;
      const now = Date.now();
      const moved = events.filter((event) => event.calendarId === id);
      setCalendars((current) => current.filter((calendar) => calendar.id !== id));
      setEvents((current) => current.filter((event) => event.calendarId !== id));
      setTrashEvents((current) => [...moved.map((event) => ({ ...event, deletedAt: now, deletedWithCalendarAt: now })), ...current]);
      enqueue(async () => {
        try {
          const calendar = await repository.get("calendars", id);
          if (!calendar) return;
          const trashed = trashCalendar(calendar, await repository.list("events"), now);
          await repository.applySyncChanges({
            entities: [
              { store: "calendars", entity: trashed.calendar },
              ...trashed.events.map((entity) => ({ store: "events" as const, entity })),
            ],
            tombstones: [],
            deleteTombstoneIds: [],
          });
        } catch (reason) {
          fail(reason, "Không xóa được lịch cục bộ.");
        }
      });
    },
    [calendars, enqueue, events, fail, repository],
  );

  const removeAccountCalendars = useCallback(
    (email: string) => {
      const ids = calendars.filter((calendar) => calendar.accountEmail === email).map((calendar) => calendar.id);
      if (ids.length === 0) return;
      const removedEvents = events.filter((event) => ids.includes(event.calendarId));
      setCalendars((current) => current.filter((calendar) => !ids.includes(calendar.id)));
      setEvents((current) => current.filter((event) => !ids.includes(event.calendarId)));
      enqueue(async () => {
        try {
          for (const event of removedEvents) await repository.permanentDelete("events", event.id);
          for (const calendarId of ids) await repository.permanentDelete("calendars", calendarId);
        } catch (reason) {
          fail(reason, "Không xóa được dữ liệu Google cục bộ.");
        }
      });
    },
    [calendars, enqueue, events, fail, repository],
  );

  const save = useCallback(
    (input: EventInput): CalEvent => {
      const now = Date.now();
      const existing = input.id ? events.find((event) => event.id === input.id) : undefined;
      const id = input.id ?? tempId();
      const next = mergeEventEdit(existing, { ...input, reminders: normalizeReminders(input.reminders) }, id, now);
      assertValid(validateEvent(next));
      setEvents((current) => upsertLocal(current, id, next));
      enqueue(async () => {
        try {
          await repository.put("events", eventToEntity(next, now, next.createdAt ?? now));
        } catch (reason) {
          fail(reason, "Không lưu được sự kiện cục bộ.");
        }
      });
      return next;
    },
    [enqueue, events, fail, repository],
  );

  const remove = useCallback(
    (id: string) => {
      const target = events.find((event) => event.id === id);
      if (!target) return;
      const deletedAt = Date.now();
      setEvents((current) => current.filter((event) => event.id !== id));
      setTrashEvents((current) => [{ ...target, deletedAt }, ...current]);
      enqueue(async () => {
        try {
          await repository.softDelete("events", id, deletedAt);
        } catch (reason) {
          fail(reason, "Không xóa được sự kiện cục bộ.");
        }
      });
    },
    [enqueue, events, fail, repository],
  );

  /** Sửa chuỗi lặp. `input` mô tả lần ở `occurrenceDate`. */
  const saveRecurring = useCallback(
    (input: EventInput, scope: SeriesScope, occurrenceDate?: string) => {
      const series = events.find((event) => event.id === input.id);
      if (!series?.recurrence) {
        save(input);
        return;
      }
      const now = Date.now();
      const planned = planSeriesSave(
        series,
        { ...input, reminders: normalizeReminders(input.reminders) },
        scope,
        occurrenceDate ?? series.date,
        tempId(),
        now,
      );
      // Kiểm tra hết trước khi ghi: không được cắt chuỗi cũ rồi mới phát hiện phần mới không hợp lệ.
      for (const event of planned) assertValid(validateEvent(event));
      setEvents((current) => planned.reduce((list, event) => upsertLocal(list, event.id, event), current));
      enqueue(async () => {
        try {
          await repository.applySyncChanges({
            entities: planned.map((event) => ({ store: "events" as const, entity: eventToEntity(event, now, event.createdAt ?? now) })),
            tombstones: [],
            deleteTombstoneIds: [],
          });
        } catch (reason) {
          fail(reason, "Không lưu được chuỗi sự kiện.");
        }
      });
    },
    [enqueue, events, fail, repository, save],
  );

  /** Trả "trimmed" khi chuỗi còn lại (chỉ đổi quy tắc), "trashed" khi cả chuỗi vào Thùng rác. */
  const removeRecurring = useCallback(
    (id: string, scope: SeriesScope, occurrenceDate?: string): "trimmed" | "trashed" => {
      const target = events.find((event) => event.id === id);
      const next = target && occurrenceDate ? planSeriesDelete(target, scope, occurrenceDate, Date.now()) : null;
      if (next) {
        save(next);
        return "trimmed";
      }
      remove(id);
      return "trashed";
    },
    [events, remove, save],
  );

  /**
   * Hoàn tác xóa một phần chuỗi: chỉ trả lại quy tắc lặp, giữ nguyên phần còn lại của bản ghi
   * đang lưu (etag Google có thể đã đổi từ lúc xóa).
   */
  const restoreRecurrence = useCallback(
    (previous: CalEvent) => {
      enqueue(async () => {
        try {
          const current = await repository.get("events", previous.id);
          if (!current || !previous.recurrence) return;
          await repository.put("events", {
            ...current,
            recurrence: toRecurrenceLines(previous.recurrence, previous.date),
            updatedAt: Date.now(),
          });
          void loadAll();
        } catch (reason) {
          fail(reason, "Không khôi phục được chuỗi sự kiện.");
        }
      });
    },
    [enqueue, fail, loadAll, repository],
  );

  const restore = useCallback(
    (event: CalEvent) => {
      setTrashEvents((current) => current.filter((item) => item.id !== event.id));
      setEvents((current) => upsertLocal(current, event.id, event));
      enqueue(async () => {
        try {
          const calendar = await repository.get("calendars", event.calendarId);
          if (calendar && calendar.deletedAt !== null) {
            const all = await repository.list("events", { includeDeleted: true });
            await repository.applySyncChanges({
              entities: markTrashedWithCalendar(calendar, all, Date.now()).map((entity) => ({ store: "events" as const, entity })),
              tombstones: [],
              deleteTombstoneIds: [],
            });
            await repository.restore("calendars", event.calendarId);
          }
          await repository.restore("events", event.id);
          void loadAll();
        } catch (reason) {
          fail(reason, "Không khôi phục được sự kiện cục bộ.");
        }
      });
    },
    [enqueue, fail, loadAll, repository],
  );

  const permanentDeleteEvent = useCallback(
    (id: string) => {
      setTrashEvents((current) => current.filter((event) => event.id !== id));
      enqueue(async () => {
        try {
          await repository.permanentDelete("events", id);
        } catch (reason) {
          fail(reason, "Không xóa vĩnh viễn được sự kiện.");
        }
      });
    },
    [enqueue, fail, repository],
  );

  return {
    calendars,
    events,
    hidden,
    trashEvents,
    ready,
    error,
    loadAll,
    save,
    saveRecurring,
    removeRecurring,
    restoreRecurrence,
    remove,
    restore,
    permanentDeleteEvent,
    toggleCalendar,
    saveCalendar,
    removeCalendar,
    removeAccountCalendars,
  };
}

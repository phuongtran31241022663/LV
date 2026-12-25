import type { CalendarEntity, EventEntity } from "./entities";

/**
 * Xóa Calendar: Calendar và Event của nó vào Thùng rác (FR-CAL-008).
 * `deletedWithCalendarAt` đánh dấu trên chính Event để đồng bộ KHÔNG xóa bên Google (FR-CAL-009):
 * dấu đi theo Event qua Drive và vẫn đúng khi Calendar đã được khôi phục.
 */
export function trashCalendar(
  calendar: CalendarEntity,
  events: EventEntity[],
  now: number,
): { calendar: CalendarEntity; events: EventEntity[] } {
  return {
    calendar: { ...calendar, deletedAt: now, updatedAt: now },
    events: events
      .filter((event) => event.calendarId === calendar.id && event.deletedAt === null)
      .map((event) => ({ ...event, deletedAt: now, updatedAt: now, deletedWithCalendarAt: now })),
  };
}

/**
 * Dữ liệu đã xóa trước khi có dấu: gắn dấu cho Event xóa cùng lúc với Calendar,
 * gọi TRƯỚC khi khôi phục Calendar (sau đó không còn suy ra được nữa).
 */
export function markTrashedWithCalendar(calendar: CalendarEntity, events: EventEntity[], now: number): EventEntity[] {
  if (calendar.deletedAt === null) return [];
  return events
    .filter((event) => event.calendarId === calendar.id && event.deletedAt === calendar.deletedAt)
    .filter((event) => event.deletedWithCalendarAt !== event.deletedAt)
    .map((event) => ({ ...event, deletedWithCalendarAt: event.deletedAt, updatedAt: now }));
}

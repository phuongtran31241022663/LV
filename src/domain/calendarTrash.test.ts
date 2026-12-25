import { describe, expect, it } from "vitest";
import type { CalendarEntity, EventEntity } from "./entities";
import { markTrashedWithCalendar, trashCalendar } from "./calendarTrash";

it("xóa Calendar: Event vào Thùng rác, giữ googleEventId nhưng đánh dấu để đồng bộ không xóa bên Google", () => {
  const calendar = { id: "c", deletedAt: null } as CalendarEntity;
  const events = [
    { id: "a", calendarId: "c", deletedAt: null, googleEventId: "g", googleUpdatedAt: 5 },
    { id: "b", calendarId: "c", deletedAt: 3, googleEventId: "g2", googleUpdatedAt: 5 },
    { id: "x", calendarId: "other", deletedAt: null },
  ] as EventEntity[];
  const result = trashCalendar(calendar, events, 10);
  expect(result.calendar.deletedAt).toBe(10);
  expect(result.events).toEqual([expect.objectContaining({ id: "a", deletedAt: 10, googleEventId: "g", googleUpdatedAt: 5, deletedWithCalendarAt: 10 })]);
});

it("dữ liệu xóa trước khi có dấu: chỉ gắn cho Event xóa cùng lúc với Calendar", () => {
  const calendar = { id: "c", deletedAt: 10 } as CalendarEntity;
  const events = [
    { id: "a", calendarId: "c", deletedAt: 10 },
    { id: "b", calendarId: "c", deletedAt: 3 },
    { id: "x", calendarId: "other", deletedAt: 10 },
  ] as EventEntity[];
  expect(markTrashedWithCalendar(calendar, events, 20)).toEqual([expect.objectContaining({ id: "a", deletedWithCalendarAt: 10, updatedAt: 20 })]);
});

import { describe, expect, it } from "vitest";
import { buildReminderItems, countdownEvents, reminderEvents } from "./countdown";
import type { CalEvent } from "./calendars";

describe("buildReminderItems", () => {
  it("uses 09:00 local time for a date-only task", () => {
    const now = Date.UTC(2026, 11, 18, 0, 0);
    const items = buildReminderItems(
      [{ id: "t1", title: "Việc", done: false, parentId: null, dueDate: "2026-12-18", dueTime: null, important: false, urgent: false, note: "", createdAt: 1 }],
      [],
      now,
    );
    expect(items).toHaveLength(1);
    expect(items[0].target.toISOString()).toBe("2026-12-18T02:00:00.000Z");
  });
});

describe("nguồn sự kiện của Đếm ngược và chuông, không theo khoảng lịch đang xem", () => {
  const now = Date.parse("2026-12-22T10:00:00+07:00");
  const event = (patch: Partial<CalEvent>): CalEvent =>
    ({ id: "e", title: "S", date: "2026-12-01", allDay: false, start: 540, end: 600, calendarId: "c", note: "", ...patch });
  const daily = event({ id: "d", recurrence: { freq: "daily", interval: 1, endType: "never" } });

  it("chuỗi lặp chỉ lấy lần kế tiếp chưa bắt đầu; sự kiện đơn lấy dù còn xa", () => {
    const far = event({ id: "far", date: "2029-05-01" });
    expect(countdownEvents([daily, far], now).map((e) => [e.id, e.date])).toEqual([
      ["d@2026-12-23", "2026-12-23"],
      ["far", "2029-05-01"],
    ]);
  });

  it("chuỗi đã hết thì không còn lần nào", () => {
    const ended = event({ recurrence: { freq: "daily", interval: 1, endType: "date", endDate: "2026-12-10" } });
    expect(countdownEvents([ended], now)).toEqual([]);
  });

  it("chuông lấy các lần từ hôm qua tới hết khoảng nhắc xa nhất", () => {
    const dates = reminderEvents([daily], now).map((e) => e.date);
    expect(dates[0]).toBe("2026-12-21");
    expect(dates).toContain("2027-01-19"); // 28 ngày sau: mốc nhắc tối đa
  });
});

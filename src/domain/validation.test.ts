import { describe, expect, it } from "vitest";
import { validateEvent, validateTask } from "./validation";

describe("domain validation", () => {
  it("rejects invalid task dates and times", () => {
    expect(validateTask({ title: "Việc", parentId: null, dueDate: "2026-02-30", dueTime: 1440 })).toEqual([
      "Ngày hạn Task không hợp lệ.",
      "Giờ hạn Task không hợp lệ.",
    ]);
  });

  it("enforces event reminder and recurrence limits", () => {
    const errors = validateEvent({
      title: "Họp",
      date: "2026-12-18",
      endDate: "2026-12-18",
      allDay: true,
      start: 0,
      end: 1440,
      calendarId: "calendar-1",
      reminders: [40321],
      recurrence: { freq: "daily", interval: 1, endType: "count", count: 731 },
    });
    expect(errors).toContain("Mốc nhắc phải từ 0 đến 40320 phút.");
    expect(errors).toContain("Số lần lặp phải từ 1 đến 730.");
  });
});

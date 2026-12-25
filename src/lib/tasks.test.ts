import { describe, expect, it } from "vitest";
import { getTaskStatus } from "./tasks";

describe("getTaskStatus", () => {
  it("does not mark a timed task overdue at the exact deadline", () => {
    const task = { done: false, dueDate: "2026-12-18", dueTime: 10 * 60 };
    const deadline = Date.UTC(2026, 11, 18, 3, 0); // 10:00 Asia/Ho_Chi_Minh
    expect(getTaskStatus(task, deadline)).toBe("incomplete");
    expect(getTaskStatus(task, deadline + 1)).toBe("overdue");
  });

  it("marks a date-only task overdue from the next local day", () => {
    const task = { done: false, dueDate: "2026-12-18", dueTime: null };
    const nextDay = Date.UTC(2026, 11, 18, 17, 0); // 00:00 ngày 19 tại Việt Nam
    expect(getTaskStatus(task, nextDay - 1)).toBe("incomplete");
    expect(getTaskStatus(task, nextDay)).toBe("overdue");
  });

  it("always treats a completed task as completed", () => {
    expect(getTaskStatus({ done: true, dueDate: "2020-01-01", dueTime: null }, Date.now())).toBe("completed");
  });
});

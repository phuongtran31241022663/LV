import { describe, expect, it } from "vitest";
import { activityDurationMinutes, type ActivityRecord } from "./activityStore";

const base: ActivityRecord = {
  id: "a1",
  title: "Đọc",
  type: "range",
  date: "2026-12-18",
  startTime: "23:30",
  endDate: "2026-12-19",
  endTime: "00:15",
  note: "",
  status: "completed",
  createdAt: 1,
  updatedAt: 1,
};

describe("activityDurationMinutes", () => {
  it("calculates across midnight independently of browser timezone", () => {
    expect(activityDurationMinutes(base)).toBe(45);
  });
});

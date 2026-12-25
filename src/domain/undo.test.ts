import { describe, expect, it } from "vitest";
import { activityFinish } from "./activityFinish";
import { tasksToRestore } from "./taskTrash";

describe("tasksToRestore", () => {
  const rows = [
    { id: "p", parentId: null, deletedAt: 10 },
    { id: "a", parentId: "p", deletedAt: 10 },
    { id: "old", parentId: "p", deletedAt: 3 },
    { id: "live", parentId: "p", deletedAt: null },
    { id: "x", parentId: null, deletedAt: 10 },
  ];

  it("khôi phục việc cha cùng các việc con bị xóa trong cùng lần đó (FR-TRS-003)", () => {
    expect(tasksToRestore(rows, "p").map((r) => r.id)).toEqual(["p", "a"]);
  });

  it("không có gì trong Thùng rác thì không làm gì", () => {
    expect(tasksToRestore(rows, "live")).toEqual([]);
  });
});

describe("activityFinish (FR-ACT-006)", () => {
  const now = new Date(2026, 11, 22, 10, 0);

  it("kết thúc vào ngày giờ hiện tại, kể cả đã qua ngày", () => {
    expect(activityFinish({ date: "2026-12-21", startTime: "08:00" }, now)).toEqual({ endDate: "2026-12-22", endTime: "10:00" });
  });

  it("giờ bắt đầu còn ở tương lai thì kết thúc đúng lúc bắt đầu, không âm (FR-ACT-005)", () => {
    expect(activityFinish({ date: "2026-12-22", startTime: "11:00" }, now)).toEqual({ endDate: "2026-12-22", endTime: "11:00" });
  });
});

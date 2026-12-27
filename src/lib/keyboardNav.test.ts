import { describe, expect, it } from "vitest";
import { fromKey, toKey } from "./date";
import { arrowTarget } from "./keyboardNav";

const move = (key: string, from: string, skipWeekend = false) => {
  const next = arrowTarget(key, fromKey(from), skipWeekend);
  return next && toKey(next);
};

describe("arrowTarget", () => {
  it("← → giảm/tăng 1 ngày, ↑ ↓ giảm/tăng 1 tuần", () => {
    expect(move("ArrowLeft", "2026-12-23")).toBe("2026-12-22");
    expect(move("ArrowRight", "2026-12-23")).toBe("2026-12-24");
    expect(move("ArrowUp", "2026-12-23")).toBe("2026-12-16");
    expect(move("ArrowDown", "2026-12-23")).toBe("2026-12-30");
  });
  it("đi qua ranh giới năm", () => {
    expect(move("ArrowRight", "2026-12-31")).toBe("2027-01-01");
  });
  it("tuần ẩn cuối tuần: bỏ qua T7, CN", () => {
    expect(move("ArrowRight", "2026-12-25", true)).toBe("2026-12-28");
    expect(move("ArrowLeft", "2026-12-28", true)).toBe("2026-12-25");
    expect(move("ArrowDown", "2026-12-25", true)).toBe("2027-01-01");
  });
  it("phím khác không làm gì", () => {
    expect(move("Enter", "2026-12-23")).toBeNull();
  });
});

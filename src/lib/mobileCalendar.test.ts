import { describe, expect, it } from "vitest";
import { isAwayFromToday, swipeDirection } from "./mobileCalendar";

describe("swipeDirection", () => {
  it("vuốt trái sang kỳ sau, vuốt phải về kỳ trước", () => {
    expect(swipeDirection(-150, 10, 390, 300)).toBe(1);
    expect(swipeDirection(150, 10, 390, 300)).toBe(-1);
  });
  it("vuốt nhanh và ngắn vẫn tính", () => expect(swipeDirection(-60, 0, 390, 100)).toBe(1));
  it("bỏ qua vuốt chậm ngắn và cuộn dọc", () => {
    expect(swipeDirection(-60, 0, 390, 600)).toBe(0);
    expect(swipeDirection(-120, 200, 390, 200)).toBe(0);
  });
});

describe("isAwayFromToday", () => {
  const today = new Date(2026, 11, 26);
  const away = (view: Parameters<typeof isAwayFromToday>[0], cursor: Date) => isAwayFromToday(view, cursor, today, 1);
  it("so theo kỳ đang xem", () => {
    expect(away("day", new Date(2026, 11, 25))).toBe(true);
    expect(away("week", new Date(2026, 11, 21))).toBe(false);
    expect(away("week", new Date(2026, 11, 28))).toBe(true);
    expect(away("month", new Date(2026, 11, 1))).toBe(false);
    expect(away("month", new Date(2027, 0, 26))).toBe(true);
    expect(away("year", new Date(2026, 0, 1))).toBe(false);
    expect(away("schedule", new Date(2026, 11, 10))).toBe(false);
    expect(away("schedule", new Date(2026, 11, 27))).toBe(true);
  });
});

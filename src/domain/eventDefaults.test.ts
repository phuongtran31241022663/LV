import { expect, it } from "vitest";
import { defaultAllDayReminders, defaultCalendarId, defaultTimedReminders } from "./eventDefaults";

it("lịch chưa đặt mặc định thì lấy mặc định chung", () => {
  expect(defaultTimedReminders([], 10)).toEqual([10]);
  expect(defaultTimedReminders(undefined, 30)).toEqual([30]);
});

it("lịch có mặc định riêng thì dùng của lịch", () => {
  expect(defaultTimedReminders([60], 10)).toEqual([60]);
});

it("tắt nhắc trong Cài đặt thì không điền mốc nào", () => {
  expect(defaultTimedReminders([], null)).toEqual([]);
});

it("sự kiện cả ngày: 09:00 ngày hôm trước; tắt nhắc thì không điền", () => {
  expect(defaultAllDayReminders("09:00", 10)).toEqual([900]);
  expect(defaultAllDayReminders("20:30", 10)).toEqual([210]);
  expect(defaultAllDayReminders("09:00", null)).toEqual([]);
});

it("lịch chọn sẵn bỏ qua lịch đang ẩn", () => {
  expect(defaultCalendarId([{ id: "a", hidden: true }, { id: "b" }])).toBe("b");
  expect(defaultCalendarId([{ id: "a", hidden: true }])).toBe("a");
  expect(defaultCalendarId([])).toBe("");
});

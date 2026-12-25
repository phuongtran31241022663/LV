// Test tái hiện lỗi đã biết (xem QA/00-KNOWN-LEADS.md, mục L-01). Quy ước: QA/PROTOCOL.md §7.
// `it.fails` = lỗi CHƯA sửa: test báo xanh khi lỗi còn đó và tự báo đỏ khi lỗi được sửa,
// lúc đó phải đổi thành `it(...)` thường (đó là phần việc của bước sửa lỗi).
import { describe, expect, it } from "vitest";
import type { CalEvent } from "./calendars";
import { expandRecurringEvents } from "./rrule";

const daily = (date: string) =>
  ({
    id: "evt",
    date,
    endDate: date,
    recurrence: { freq: "daily", interval: 1, endType: "never" },
  }) as unknown as CalEvent;

describe("khai triển sự kiện lặp không có ngày kết thúc", () => {
  it("đối chứng: sự kiện lặp hằng ngày bắt đầu 01/12/2026 có đủ 31 lần trong tháng 12/2026", () => {
    expect(expandRecurringEvents([daily("2026-12-01")], "2026-12-01", "2026-12-31")).toHaveLength(31);
  });

  // L-01: chủ dự án chốt làm giống Google Calendar (24/12/2026), mà Google giới hạn 730 lần
  // (BR-07), nên chuỗi hằng ngày bắt đầu 01/01/2024 dừng ở 30/12/2025 là đúng.
  it("L-01: chuỗi hằng ngày không giới hạn dừng ở lần thứ 730", () => {
    const last = expandRecurringEvents([daily("2024-01-01")], "2025-12-01", "2026-12-31").map((item) => item.date);
    expect(last).toHaveLength(30);
    expect(last.at(-1)).toBe("2025-12-30");
  });
});

describe("COUNT và EXDATE", () => {
  it.fails("QA-005: EXDATE phải làm giảm số lần của COUNT theo RFC 5545", () => {
    const event = {
      ...daily("2026-12-01"),
      recurrence: { freq: "daily", interval: 1, endType: "count", count: 3, exdates: ["2026-12-02"] },
    } as CalEvent;
    const expanded = expandRecurringEvents([event], "2026-12-01", "2026-12-10");
    expect(expanded.map((item) => item.date)).toEqual(["2026-12-01", "2026-12-03"]);
  });
});

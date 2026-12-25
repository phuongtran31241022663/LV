import { describe, expect, it } from "vitest";
import type { CalEvent } from "../lib/calendars";
import { expandRecurringEvents } from "../lib/rrule";
import { validateEvent } from "./validation";
import { mergeEventEdit, occurrenceView, planMove, planSeriesDelete, planSeriesSave, type SeriesScope } from "./seriesEdit";

const series = (patch: Partial<CalEvent> = {}): CalEvent => ({
  id: "s", title: "Họp", date: "2026-12-07", endDate: "2026-12-07", allDay: false, start: 540, end: 600,
  calendarId: "c", note: "", recurrence: { freq: "daily", interval: 1, endType: "never" }, ...patch,
});

const dates = (events: CalEvent[], to = "2026-12-20") =>
  expandRecurringEvents(events, "2026-12-01", to).map((e) => `${e.date}:${e.title}`).sort();

/** Người dùng mở lần `at`, sửa `patch`, chọn phạm vi. */
const edit = (parent: CalEvent, at: string, patch: Partial<CalEvent>, scope: SeriesScope) =>
  planSeriesSave(parent, { ...occurrenceView(parent, at), ...patch }, scope, at, "new", 1);

describe("sửa một phần chuỗi lặp", () => {
  it.each(["this", "following", "all"] as const)("chỉ đổi tên, phạm vi %s: không mất lần nào", (scope) => {
    const parent = series();
    const result = edit(parent, "2026-12-10", { title: "Mới" }, scope);
    for (const event of result) expect(validateEvent({ ...event })).toEqual([]);
    expect(dates(result).map((d) => d.slice(0, 10))).toEqual(dates([parent]).map((d) => d.slice(0, 10)));
  });

  it("chỉ lần này: đổi ngày thì đúng ngày mới, dài đúng một ngày", () => {
    const result = edit(series(), "2026-12-10", { date: "2026-12-30", endDate: "2026-12-30" }, "this");
    expect(result[1]).toMatchObject({ date: "2026-12-30", endDate: "2026-12-30", recurrence: undefined });
    expect(result[0]?.recurrence?.exdates).toEqual(["2026-12-10"]);
  });

  it("lần này trở đi: chỉ lấy số lần còn lại của COUNT", () => {
    const parent = series({ recurrence: { freq: "daily", interval: 1, endType: "count", count: 5 } });
    const result = edit(parent, "2026-12-09", { title: "Mới" }, "following");
    expect(dates(result)).toEqual(["2026-12-07:Họp", "2026-12-08:Họp", "2026-12-09:Mới", "2026-12-10:Mới", "2026-12-11:Mới"]);
  });

  it("lần này trở đi: lần đã xóa trước đó không sống lại", () => {
    const parent = series({ recurrence: { freq: "daily", interval: 1, endType: "never", exdates: ["2026-12-12"] } });
    const result = edit(parent, "2026-12-10", { title: "Mới" }, "following");
    expect(dates(result).some((d) => d.startsWith("2026-12-12"))).toBe(false);
  });

  it("toàn bộ chuỗi: giữ ngày bắt đầu và ngoại lệ khi chỉ đổi tên từ lần giữa", () => {
    const parent = series({ recurrence: { freq: "daily", interval: 1, endType: "never", exdates: ["2026-12-08"] } });
    // form không gửi exdates khi quy tắc được dựng lại
    const [next] = edit(parent, "2026-12-10", { title: "Mới", recurrence: { freq: "daily", interval: 1, endType: "never" } }, "all");
    expect(next).toMatchObject({ id: "s", date: "2026-12-07", recurrence: { exdates: ["2026-12-08"] } });
  });

  it("xóa 'lần này trở đi' ở lần đầu nghĩa là xóa cả chuỗi", () => {
    expect(planSeriesDelete(series(), "following", "2026-12-07", 1)).toBeNull();
  });
});

describe("kéo thả", () => {
  it("sự kiện đơn: ngày kết thúc đi theo, giữ độ dài", () => {
    const single = series({ recurrence: undefined });
    const moved = planMove(single, "2026-12-30")!;
    expect(moved).toMatchObject({ date: "2026-12-30", endDate: "2026-12-30", start: 540, end: 600 });
    expect(validateEvent(moved)).toEqual([]);
  });

  it("chuỗi hằng tuần: kéo một lần sang thứ khác, 'trở đi' đổi thứ, phần trước giữ nguyên", () => {
    const parent = series({ recurrence: { freq: "weekly", interval: 1, endType: "never", byday: ["MO"] } });
    const moved = planMove(occurrenceView(parent, "2026-12-14"), "2026-12-15")!;
    const result = planSeriesSave(parent, { ...moved, id: "s" }, "following", "2026-12-14", "new", 1);
    expect(dates(result, "2026-12-30")).toEqual(["2026-12-07:Họp", "2026-12-15:Họp", "2026-12-22:Họp", "2026-12-29:Họp"]);
  });

  it("thả đúng chỗ cũ thì không làm gì", () => {
    expect(planMove(series(), "2026-12-07")).toBeNull();
  });
});

describe("giữ liên kết Google khi sửa", () => {
  const linked = series({ recurrence: undefined, googleEventId: "g1", googleCalendarId: "gc", googleUpdatedAt: 5 });
  // đúng những trường form gửi: không có trường google*
  const fromForm = { title: "Mới", date: linked.date, allDay: false, start: 540, end: 600, calendarId: "c", note: "" };

  it("cùng lịch: giữ googleEventId để lần đồng bộ sau cập nhật, không tạo bản trùng", () => {
    expect(mergeEventEdit(linked, fromForm, "s", 9)).toMatchObject({ googleEventId: "g1", googleUpdatedAt: 5 });
  });

  it("bản tách ra từ chuỗi không mượn liên kết của chuỗi cũ", () => {
    const result = planSeriesSave(series({ googleEventId: "g1" }), { ...occurrenceView(series({ googleEventId: "g1" }), "2026-12-10") }, "this", "2026-12-10", "new", 1);
    expect(result[1]?.googleEventId).toBeUndefined();
  });
});

/** Kéo lần `at` sang `to`, chọn phạm vi. */
const drag = (parent: CalEvent, at: string, to: string, scope: SeriesScope) =>
  planSeriesSave(parent, { ...planMove(occurrenceView(parent, at), to)!, id: parent.id }, scope, at, "new", 1);
const days = (events: CalEvent[], to = "2026-12-31") => {
  for (const event of events) expect(validateEvent({ ...event })).toEqual([]);
  return expandRecurringEvents(events, "2026-10-01", to).map((e) => e.date).sort();
};
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `2026-12-${String(from + i).padStart(2, "0")}`);

describe("dời ngày cả chuỗi hoặc từ một lần trở đi", () => {
  const until = series({
    date: "2026-12-01", endDate: "2026-12-01",
    recurrence: { freq: "daily", interval: 1, endType: "date", endDate: "2026-12-10" },
  });

  it("có ngày kết thúc: ngày kết thúc đi theo, không mất lần nào", () => {
    expect(days(drag(until, "2026-12-03", "2026-12-06", "all"))).toEqual(range(4, 13));
    expect(days(drag(until, "2026-12-10", "2026-12-12", "all"))).toEqual(range(3, 12));
    expect(days(drag(until, "2026-12-10", "2026-12-12", "following"))).toEqual([...range(1, 9), "2026-12-12"]);
  });

  it("thứ n hằng tháng: mọi tháng theo thứ mới", () => {
    const monthly = series({
      date: "2026-10-05", endDate: "2026-10-05",
      recurrence: { freq: "monthly", interval: 1, endType: "never", monthMode: "nth", nth: 1, byday: ["MO"], exdates: ["2026-11-02"] },
    });
    expect(days(drag(monthly, "2026-12-07", "2026-12-15", "all"))).toEqual(["2026-10-20", "2026-12-15"]);
  });

  it("hằng tháng theo ngày: ngoại lệ đi theo đúng tháng", () => {
    const monthly = series({
      date: "2026-10-10", endDate: "2026-10-10",
      recurrence: { freq: "monthly", interval: 1, endType: "never", monthMode: "dom", exdates: ["2026-11-10"] },
    });
    expect(days(drag(monthly, "2026-12-10", "2026-12-12", "all"))).toEqual(["2026-10-12", "2026-12-12"]);
  });

  const weekly = series({
    date: "2026-11-30", endDate: "2026-11-30",
    recurrence: { freq: "weekly", interval: 2, endType: "never", byday: ["MO", "SA"] },
  });

  it("lặp nhiều thứ: chỉ thứ bị kéo đổi, thứ còn lại giữ nguyên", () => {
    expect(days(drag(weekly, "2026-12-14", "2026-12-16", "all"), "2026-12-20")).toEqual(["2026-12-02", "2026-12-05", "2026-12-16", "2026-12-19"]);
  });

  it("lặp nhiều thứ, 'trở đi': không mất lần đứng trước lần bị kéo trong cùng tuần", () => {
    const parent = series({ recurrence: { freq: "weekly", interval: 1, endType: "never", byday: ["MO", "WE"] } });
    expect(days(drag(parent, "2026-12-14", "2026-12-17", "following"), "2026-12-24")).toEqual(
      ["2026-12-07", "2026-12-09", "2026-12-16", "2026-12-17", "2026-12-23", "2026-12-24"],
    );
  });

  it("bỏ lặp từ lần giữa: còn sự kiện ở ngày đang xem, không nhảy về ngày đầu chuỗi", () => {
    const parent = series({ date: "2026-12-01", endDate: "2026-12-01" });
    const result = edit(parent, "2026-12-10", { recurrence: undefined }, "all");
    expect(days(result)).toEqual(["2026-12-10"]);
  });
});

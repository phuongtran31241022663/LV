import { describe, expect, it } from "vitest";
import type { CalEvent } from "./calendars";
import { expandRecurringEvents, parseRRULE, parseRecurrenceLines, previewOccurrences, toRRULE } from "./rrule";
import type { RecurrenceRule } from "./calendars";

describe("RRULE", () => {
  it("round-trips weekly rules", () => {
    const rule: RecurrenceRule = { freq: "weekly", interval: 1, endType: "count", count: 3, byday: ["MO", "WE"] };
    const encoded = toRRULE(rule, "2026-12-14");
    expect(encoded).toBe("RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=3");
    expect(parseRRULE(encoded ?? "", "2026-12-14")).toEqual(rule);
  });

  it("limits previews by the requested count", () => {
    const rule: RecurrenceRule = { freq: "daily", interval: 1, endType: "never" };
    expect(previewOccurrences(rule, "2026-12-18", 730)).toHaveLength(730);
  });

  it("keeps RDATE and removes EXDATE from expanded occurrences", () => {
    const rule: RecurrenceRule = {
      freq: "daily",
      interval: 1,
      endType: "count",
      count: 3,
      rdates: ["2026-12-25"],
      exdates: ["2026-12-19"],
    };
    const lines = [toRRULE(rule, "2026-12-18") ?? "", "RDATE:20261225", "EXDATE:20261219"];
    const parsed = parseRecurrenceLines(lines, "2026-12-18");
    expect(parsed?.rdates).toEqual(["2026-12-25"]);
    expect(parsed?.exdates).toEqual(["2026-12-19"]);
    expect(previewOccurrences(parsed!, "2026-12-18", 10).map((d) => d.getDate())).toEqual([18, 20, 21, 25]);
  });
});

describe("parseRecurrenceLines: EXDATE/RDATE in the forms Google sends", () => {
  const rrule = "RRULE:FREQ=WEEKLY;BYDAY=SU";
  it("reads the local YYYY-MM-DD form", () => {
    expect(parseRecurrenceLines([rrule, "EXDATE:2026-12-20,2026-12-27"], "2026-12-13")?.exdates).toEqual(["2026-12-20", "2026-12-27"]);
  });
  it("reads TZID and VALUE=DATE forms", () => {
    const rule = parseRecurrenceLines([rrule, "EXDATE;TZID=Asia/Ho_Chi_Minh:20261220T090000", "EXDATE;VALUE=DATE:20261227", "RDATE;VALUE=DATE:20270103"], "2026-12-13");
    expect(rule?.exdates).toEqual(["2026-12-20", "2026-12-27"]);
    expect(rule?.rdates).toEqual(["2027-01-03"]);
  });
  it("converts UTC times to the Vietnam date", () => {
    expect(parseRecurrenceLines([rrule, "EXDATE:20261220T170000Z"], "2026-12-13")?.exdates).toEqual(["2026-12-21"]);
    expect(parseRecurrenceLines([rrule, "EXDATE:20261220T020000Z"], "2026-12-13")?.exdates).toEqual(["2026-12-20"]);
  });
});

describe("chuỗi lặp bắt đầu từ lâu (BR-07: tối đa 730 lần, không phải tối đa 6 năm)", () => {
  it.each([
    ["yearly", "1990-12-10", "2026-12-10"],
    ["monthly", "2020-01-15", "2026-12-15"],
    ["weekly", "2020-01-06", "2026-12-07"],
  ] as const)("%s từ %s còn hiện ngày %s", (freq, start, expected) => {
    const event = { id: "e", date: start, endDate: start, recurrence: { freq, interval: 1, endType: "never" } } as unknown as CalEvent;
    expect(expandRecurringEvents([event], "2026-12-01", "2026-12-31").map((e) => e.date)).toContain(expected);
  });
});

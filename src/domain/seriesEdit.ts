// Quy tắc sửa/xóa/dời sự kiện lặp theo ba phạm vi (BR-08, FR-EVT-017..021). Logic thuần.
// Mỗi hàm trả về bản ghi cần ghi; store kiểm tra hết rồi mới ghi trong một transaction.

import type { CalEvent, RecurrenceRule } from "../lib/calendars";
import { nthOfMonth, parseDateKey, previewOccurrences, WEEKDAY_CODES } from "../lib/rrule";
import { toKey } from "../lib/date";

export type SeriesScope = "all" | "this" | "following";
export type SeriesInput = Omit<CalEvent, "id"> & { id?: string };

const DAY_MS = 86_400_000;

function addDaysKey(key: string, days: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}

function diffDays(fromKey: string, toKeyValue: string): number {
  const utc = (key: string) => {
    const date = parseDateKey(key);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  };
  return Math.round((utc(toKeyValue) - utc(fromKey)) / DAY_MS);
}

/** Chuỗi nhìn từ một lần xuất hiện: ngày bắt đầu/kết thúc là của lần đó. */
export function occurrenceView(series: CalEvent, occurrenceDate: string): CalEvent {
  const span = diffDays(series.date, series.endDate ?? series.date);
  return { ...series, date: occurrenceDate, endDate: addDaysKey(occurrenceDate, span) };
}

/** Không mang liên kết Google hay dấu "lần xuất hiện" sang bản ghi mới. */
function asNewEvent(input: SeriesInput, id: string, now: number): CalEvent {
  const { occurrenceOf: _o, googleEventId: _e, googleCalendarId: _c, googleEtag: _t, googleUpdatedAt: _u, ...rest } = input;
  return { ...rest, id, createdAt: now, updatedAt: now };
}

/**
 * Sửa một bản ghi có sẵn: giữ các trường form không gửi (liên kết Google, createdAt).
 * Đổi sang lịch khác thì bỏ liên kết Google như trước đây (chưa hỗ trợ chuyển lịch bên Google).
 */
export function mergeEventEdit(existing: CalEvent | undefined, input: SeriesInput, id: string, now: number): CalEvent {
  const moved = existing !== undefined && existing.calendarId !== input.calendarId;
  const base = moved
    ? { ...existing, googleEventId: null, googleCalendarId: null, googleEtag: null, googleUpdatedAt: null }
    : existing;
  const next: CalEvent = { ...base, ...input, id, createdAt: existing?.createdAt ?? input.createdAt ?? now, updatedAt: now };
  delete next.occurrenceOf;
  return next;
}

function isOccurrence(rule: RecurrenceRule, start: string, key: string): boolean {
  const bare = { ...rule, exdates: undefined, rdates: undefined };
  return previewOccurrences(bare, start, Number.MAX_SAFE_INTEGER, key).some((date) => toKey(date) === key);
}

const weekdayOf = (key: string) => WEEKDAY_CODES[parseDateKey(key).getDay()];

/** Số tuần (bắt đầu Thứ hai), cùng cách đếm với `rrule.ts`. */
function weekNumber(key: string): number {
  return Math.floor((diffDays("1970-01-01", key) + 3) / 7);
}

/** Ngày `day` của tháng (năm, chỉ số tháng); tháng không có ngày đó thì nhảy thêm `step` tháng. */
function dayInMonth(year: number, month: number, day: number, step: number): string {
  for (let i = 0; i < 48; i++) {
    const date = new Date(year, month + i * step, day);
    if (date.getDate() === day) return toKey(date);
  }
  return toKey(new Date(year, month, day));
}

/** Thứ `weekday` lần thứ `nth` (-1 = cuối cùng) của tháng. */
function nthWeekday(year: number, month: number, nth: number, weekday: number, step: number): string {
  for (let i = 0; i < 48; i++) {
    const first = new Date(year, month + i * step, 1);
    const offset = (weekday - first.getDay() + 7) % 7;
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const day = nth === -1 ? 1 + offset + 7 * Math.floor((lastDay - 1 - offset) / 7) : 1 + offset + 7 * (nth - 1);
    if (day <= lastDay) return toKey(new Date(first.getFullYear(), first.getMonth(), day));
  }
  return toKey(new Date(year, month, 1));
}

/** Cùng kiểu lặp: chỉ khi đó mới dời được ngày theo "vị trí trong mẫu". */
function samePattern(a: RecurrenceRule, b: RecurrenceRule): boolean {
  return a.freq === b.freq && a.interval === b.interval && (a.monthMode ?? "dom") === (b.monthMode ?? "dom");
}

/**
 * Người dùng dời một lần sang ngày khác nhưng không tự đổi thứ/thứ n của quy tắc
 * thì quy tắc đi theo. Lặp nhiều thứ: chỉ thay đúng thứ của lần bị dời.
 */
function shiftRule(rule: RecurrenceRule, before: RecurrenceRule, from: string, to: string): RecurrenceRule {
  if (from === to || !samePattern(rule, before)) return rule;
  const days = (value: RecurrenceRule) => [...(value.byday ?? [])].sort().join(",");
  if (days(rule) !== days(before) || rule.nth !== before.nth) return rule;
  if (rule.freq === "weekly" && rule.byday?.length) {
    return { ...rule, byday: Array.from(new Set(rule.byday.map((code) => (code === weekdayOf(from) ? weekdayOf(to) : code)))) };
  }
  if (rule.freq === "monthly" && rule.monthMode === "nth") {
    return { ...rule, nth: nthOfMonth(parseDateKey(to)), byday: [weekdayOf(to)] };
  }
  return rule;
}

/** Ngày tương ứng của một ngày bất kỳ trong chuỗi khi lần `from` được dời sang `to`. */
function shifter(rule: RecurrenceRule, before: RecurrenceRule, from: string, to: string): (key: string) => string {
  const delta = diffDays(from, to);
  const plain = (key: string) => addDaysKey(key, delta);
  if (delta === 0 || !samePattern(rule, before)) return plain;
  const origin = parseDateKey(from);
  const target = parseDateKey(to);
  const years = target.getFullYear() - origin.getFullYear();
  const months = years * 12 + target.getMonth() - origin.getMonth();
  switch (rule.freq) {
    case "weekly": {
      const weeks = weekNumber(to) - weekNumber(from);
      return (key) => (weekdayOf(key) === weekdayOf(from) ? plain(key) : addDaysKey(key, 7 * weeks));
    }
    case "monthly": {
      const weekday = WEEKDAY_CODES.indexOf((rule.byday?.[0] ?? weekdayOf(to)) as (typeof WEEKDAY_CODES)[number]);
      return (key) => {
        const date = parseDateKey(key);
        const month = date.getMonth() + months;
        return rule.monthMode === "nth"
          ? nthWeekday(date.getFullYear(), month, rule.nth ?? nthOfMonth(target), weekday, rule.interval)
          : dayInMonth(date.getFullYear(), month, target.getDate(), rule.interval);
      };
    }
    case "yearly":
      return (key) =>
        dayInMonth((parseDateKey(key).getFullYear() + years), target.getMonth(), target.getDate(), 12 * rule.interval);
    default:
      return plain;
  }
}

const occurrencesOf = (rule: RecurrenceRule, start: string, limit: number) =>
  previewOccurrences({ ...rule, exdates: undefined, rdates: undefined }, start, limit).map((date) => toKey(date));

const countUpTo = (rule: RecurrenceRule, start: string, key: string) =>
  previewOccurrences({ ...rule, endType: "never", exdates: undefined, rdates: undefined }, start, Number.MAX_SAFE_INTEGER, key).length;

/**
 * Phần chuỗi bắt đầu từ `anchor` sau khi lần `from` được dời sang `to`:
 * trả về ngày bắt đầu mới và quy tắc mới (kèm ngoại lệ đã dời theo).
 */
function moveRule(
  inputRule: RecurrenceRule,
  before: RecurrenceRule,
  seriesStart: string,
  anchor: string,
  from: string,
  to: string,
  exceptions: { exdates?: string[]; rdates?: string[] },
): { start: string; rule: RecurrenceRule } {
  const delta = diffDays(from, to);
  if (delta === 0) return { start: anchor, rule: { ...inputRule, ...exceptions } };
  let rule = shiftRule(inputRule, before, from, to);
  const shift = shifter(rule, before, from, to);
  // Mốc đầu mới là lần sớm nhất sau khi dời: lặp nhiều thứ thì lần bị kéo chưa chắc đứng đầu.
  const firstDates = before.freq === "none" ? [] : occurrencesOf({ ...before, endType: "never" }, seriesStart, countUpTo(before, seriesStart, anchor) + 7);
  const head = firstDates.filter((key) => key >= anchor).slice(0, 7);
  const start = (head.length ? head : [anchor]).map(shift).sort()[0]!;
  // Ngày kết thúc không bị sửa thì đi theo các lần cuối (lấy lần muộn nhất: lặp nhiều thứ có thể đổi thứ tự).
  if (before.endType === "date" && rule.endType === "date" && rule.endDate === before.endDate && samePattern(rule, before)) {
    const last = occurrencesOf(before, seriesStart, Number.MAX_SAFE_INTEGER).slice(-7).map(shift).sort().at(-1);
    if (last) rule = { ...rule, endDate: last };
  }
  const exdates = exceptions.exdates?.map((key) => {
    const shifted = shift(key);
    return isOccurrence(rule, start, shifted) ? shifted : key;
  });
  const rdates = exceptions.rdates?.map((key) => addDaysKey(key, delta));
  return { start, rule: { ...rule, exdates, rdates } };
}

function truncateBefore(series: CalEvent, rule: RecurrenceRule, occurrenceDate: string, now: number): CalEvent {
  return {
    ...series,
    updatedAt: now,
    recurrence: {
      ...rule,
      endType: "date",
      endDate: addDaysKey(occurrenceDate, -1),
      count: undefined,
      exdates: rule.exdates?.filter((key) => key < occurrenceDate),
      rdates: rule.rdates?.filter((key) => key < occurrenceDate),
    },
  };
}

/**
 * `input` mô tả LẦN đang sửa (ngày của lần đó, không phải ngày đầu chuỗi).
 * Trả về mọi bản ghi phải ghi cùng lúc.
 */
export function planSeriesSave(
  series: CalEvent,
  input: SeriesInput,
  scope: SeriesScope,
  occurrenceDate: string,
  newId: string,
  now: number,
): CalEvent[] {
  const rule = series.recurrence;
  if (!rule) return [mergeEventEdit(series, input, series.id, now)];
  const span = diffDays(input.date, input.endDate ?? input.date);
  // Chuỗi chỉ có RDATE: form không hiển thị quy tắc nên không được làm mất nó.
  const inputRule = input.recurrence ?? (rule.freq === "none" ? rule : undefined);

  if (scope === "this") {
    const exdates = Array.from(new Set([...(rule.exdates ?? []), occurrenceDate]));
    return [
      { ...series, recurrence: { ...rule, exdates }, updatedAt: now },
      asNewEvent({ ...input, recurrence: undefined }, newId, now),
    ];
  }

  if (scope === "all" || occurrenceDate <= series.date) {
    // Bỏ lặp: còn đúng một sự kiện ở ngày đang hiện trên form, không phải ngày đầu chuỗi.
    if (!inputRule) return [mergeEventEdit(series, { ...input, recurrence: undefined }, series.id, now)];
    const moved = moveRule(inputRule, rule, series.date, series.date, occurrenceDate, input.date, {
      exdates: rule.exdates,
      rdates: rule.rdates,
    });
    const next = { ...input, date: moved.start, endDate: addDaysKey(moved.start, span), recurrence: moved.rule };
    return [mergeEventEdit(series, next, series.id, now)];
  }

  const truncated = truncateBefore(series, rule, occurrenceDate, now);
  if (!inputRule) return [truncated, asNewEvent({ ...input, recurrence: undefined }, newId, now)];
  let nextRule = inputRule;
  if (nextRule.endType === "count" && rule.endType === "count" && nextRule.count === rule.count) {
    // Người dùng không đổi số lần: phần tách ra chỉ nhận số lần còn lại.
    // Đếm theo cách app đang khai triển (EXDATE không trừ vào COUNT, xem QA-005).
    const used = previewOccurrences(
      { ...rule, rdates: undefined },
      series.date,
      Number.MAX_SAFE_INTEGER,
      addDaysKey(occurrenceDate, -1),
    ).length;
    nextRule = { ...nextRule, count: Math.max(1, (rule.count ?? 1) - used) };
  }
  const later = (dates: string[] | undefined) => dates?.filter((key) => key >= occurrenceDate);
  const moved = moveRule(nextRule, rule, series.date, occurrenceDate, occurrenceDate, input.date, {
    exdates: later(rule.exdates),
    rdates: later(rule.rdates),
  });
  // Không dời ngày thì chuỗi mới bắt đầu đúng ngày trên form.
  const start = input.date === occurrenceDate ? input.date : moved.start;
  return [truncated, asNewEvent({ ...input, date: start, endDate: addDaysKey(start, span), recurrence: moved.rule }, newId, now)];
}

/** Xóa một phần chuỗi. Trả null khi phạm vi phủ cả chuỗi (đưa cả chuỗi vào Thùng rác). */
export function planSeriesDelete(series: CalEvent, scope: SeriesScope, occurrenceDate: string, now: number): CalEvent | null {
  const rule = series.recurrence;
  if (!rule || scope === "all") return null;
  if (scope === "this") {
    const exdates = Array.from(new Set([...(rule.exdates ?? []), occurrenceDate]));
    return { ...series, recurrence: { ...rule, exdates }, updatedAt: now };
  }
  if (occurrenceDate <= series.date) return null;
  return truncateBefore(series, rule, occurrenceDate, now);
}

/**
 * Kết quả kéo thả một sự kiện (hoặc một lần của chuỗi) sang ngày/giờ khác.
 * Giữ độ dài; trả null nếu không có gì đổi.
 */
export function planMove(occurrence: CalEvent, dateKey: string, startMinutes?: number): SeriesInput | null {
  const start = occurrence.allDay ? 0 : (startMinutes ?? occurrence.start);
  if (dateKey === occurrence.date && (occurrence.allDay || start === occurrence.start)) return null;
  const span = diffDays(occurrence.date, occurrence.endDate ?? occurrence.date);
  const end = occurrence.allDay
    ? 1440
    : span === 0
      ? Math.min(start + (occurrence.end - occurrence.start), 1440)
      : occurrence.end;
  const { occurrenceOf: _o, ...rest } = occurrence;
  return {
    ...rest,
    date: dateKey,
    endDate: addDaysKey(dateKey, span),
    start,
    end,
  };
}

// Chuyển đổi quy tắc lặp <-> RRULE (RFC 5545), cùng hàm mô tả và xem trước cho form.
// Ngày dùng chuỗi YYYY-MM-DD theo giờ Việt Nam.

import type { RecurrenceFreq, RecurrenceRule } from "./calendars";

export const WEEKDAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
type WeekdayCode = (typeof WEEKDAY_CODES)[number];
/** Nhãn ngắn, theo thứ trong getDay() (0 = Chủ nhật). */
export const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;
const WEEKDAY_FULL = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"] as const;

const FREQ_CODE: Record<Exclude<RecurrenceFreq, "none">, string> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
  yearly: "YEARLY",
};

const DAY_MS = 86_400_000;
/** Chặn vòng lặp vô hạn khi quy tắc không bao giờ khớp (khoảng 200 năm). */
const MAX_SCAN_DAYS = 366 * 200;

export type RecurrencePresetKey = "none" | "daily" | "weekly" | "monthly" | "yearly" | "weekdays" | "custom";

/** Nhãn tĩnh của dropdown lặp lại (không đổi theo ngày). */
export const RECURRENCE_PRESETS: { key: RecurrencePresetKey; label: string }[] = [
  { key: "none", label: "Không lặp lại" },
  { key: "daily", label: "Hằng ngày" },
  { key: "weekly", label: "Hằng tuần" },
  { key: "monthly", label: "Hằng tháng" },
  { key: "yearly", label: "Hằng năm" },
  { key: "weekdays", label: "Mỗi ngày trong tuần (Thứ 2 – Thứ 6)" },
  { key: "custom", label: "Tùy chỉnh..." },
];

function isWeekdayCode(value: string | undefined): value is WeekdayCode {
  return value !== undefined && (WEEKDAY_CODES as readonly string[]).includes(value);
}

/** Chuỗi YYYY-MM-DD -> Date (giờ địa phương, không lệch múi giờ). */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function weekdayCode(d: Date): WeekdayCode {
  return WEEKDAY_CODES[d.getDay()];
}

/** Số ngày kể từ epoch (dùng để so sánh khoảng cách ngày). */
function dayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

/** Thứ n trong tháng của ngày d (1..5), hoặc -1 nếu là lần cuối cùng của thứ đó trong tháng. */
export function nthOfMonth(d: Date): number {
  const nextWeek = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
  if (nextWeek.getMonth() !== d.getMonth()) return -1;
  return Math.ceil(d.getDate() / 7);
}

/** Thứ dùng cho lặp theo thứ n trong tháng: lấy từ byday[0] nếu có, không thì theo ngày bắt đầu. */
function monthlyWeekday(rule: RecurrenceRule, start: Date): WeekdayCode {
  const code = rule.byday?.[0];
  return isWeekdayCode(code) ? code : weekdayCode(start);
}

/** Quy tắc của một preset, tính theo ngày bắt đầu. Trả null với "custom". */
export function presetRule(key: RecurrencePresetKey, startDate: string): RecurrenceRule | null {
  const start = parseDateKey(startDate);
  const base = { interval: 1, endType: "never" as const };
  switch (key) {
    case "none":
      return { ...base, freq: "none" };
    case "daily":
      return { ...base, freq: "daily" };
    case "weekly":
      return { ...base, freq: "weekly", byday: [weekdayCode(start)] };
    case "monthly":
      return { ...base, freq: "monthly", monthMode: "nth", nth: nthOfMonth(start), byday: [weekdayCode(start)] };
    case "yearly":
      return { ...base, freq: "yearly" };
    case "weekdays":
      return { ...base, freq: "weekly", byday: ["MO", "TU", "WE", "TH", "FR"] };
    case "custom":
      return null;
  }
}

/**
 * Quy tắc -> chuỗi RRULE có tiền tố "RRULE:", hoặc null nếu không lặp.
 * startDate dùng khi lặp theo ngày mấy (BYMONTHDAY) và khi thiếu thứ/thứ n.
 */
export function toRRULE(rule: RecurrenceRule, startDate: string): string | null {
  if (rule.freq === "none") return null;
  const start = parseDateKey(startDate);
  const parts = [`FREQ=${FREQ_CODE[rule.freq]}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`);

  if (rule.freq === "weekly") {
    const days = rule.byday?.length ? rule.byday : [weekdayCode(start)];
    parts.push(`BYDAY=${days.join(",")}`);
  }
  if (rule.freq === "monthly") {
    if (rule.monthMode === "nth") {
      parts.push(`BYDAY=${rule.nth ?? nthOfMonth(start)}${monthlyWeekday(rule, start)}`);
    } else {
      parts.push(`BYMONTHDAY=${start.getDate()}`);
    }
  }

  // Không bao giờ (endType = never): không thêm COUNT hay UNTIL.
  // Giới hạn cho "không bao giờ" cần hỏi lại trước khi chốt (xem ghi chú trên form).
  if (rule.endType === "date" && rule.endDate) parts.push(`UNTIL=${rule.endDate.replaceAll("-", "")}`);
  if (rule.endType === "count" && rule.count) parts.push(`COUNT=${rule.count}`);

  return `RRULE:${parts.join(";")}`;
}

/**
 * Chuỗi RRULE -> quy tắc. Trả null nếu chuỗi có dạng form này không biểu diễn được
 * (vd. BYMONTHDAY khác ngày bắt đầu, hoặc BYxxx không hỗ trợ).
 */
export function parseRRULE(text: string, startDate: string): RecurrenceRule | null {
  const body = text.trim().replace(/^RRULE:/i, "").toUpperCase();
  const fields = new Map<string, string>();
  for (const chunk of body.split(";")) {
    const eq = chunk.indexOf("=");
    if (eq > 0) fields.set(chunk.slice(0, eq), chunk.slice(eq + 1));
  }

  const freq = (Object.keys(FREQ_CODE) as Exclude<RecurrenceFreq, "none">[]).find(
    (key) => FREQ_CODE[key] === fields.get("FREQ"),
  );
  if (!freq) return null;

  const interval = fields.has("INTERVAL") ? Number(fields.get("INTERVAL")) : 1;
  if (!Number.isInteger(interval) || interval < 1) return null;

  const start = parseDateKey(startDate);
  const rule: RecurrenceRule = { freq, interval, endType: "never" };

  const until = fields.get("UNTIL");
  const count = fields.get("COUNT");
  if (until !== undefined) {
    if (!/^\d{8}/.test(until)) return null;
    rule.endType = "date";
    rule.endDate = `${until.slice(0, 4)}-${until.slice(4, 6)}-${until.slice(6, 8)}`;
  } else if (count !== undefined) {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1) return null;
    rule.endType = "count";
    rule.count = n;
  }

  const byday = fields.get("BYDAY");
  const bymonthday = fields.get("BYMONTHDAY");
  switch (freq) {
    case "daily":
    case "yearly":
      if (byday !== undefined || bymonthday !== undefined) return null;
      return rule;
    case "weekly": {
      if (bymonthday !== undefined) return null;
      const days = byday !== undefined ? byday.split(",") : [weekdayCode(start)];
      if (!days.every(isWeekdayCode)) return null;
      rule.byday = days;
      return rule;
    }
    case "monthly": {
      if (bymonthday !== undefined) {
        if (byday !== undefined || Number(bymonthday) !== start.getDate()) return null;
        rule.monthMode = "dom";
        return rule;
      }
      if (byday === undefined) {
        rule.monthMode = "dom";
        return rule;
      }
      // Dạng "3TH" hoặc "-1TH": một thứ, có số thứ tự trong tháng.
      const m = /^(-?[1-5])(MO|TU|WE|TH|FR|SA|SU)$/.exec(byday);
      if (!m) return null;
      const nth = Number(m[1]);
      if (nth !== -1 && nth < 1) return null;
      rule.monthMode = "nth";
      rule.nth = nth;
      rule.byday = [m[2]];
      return rule;
    }
  }
}

/** Đọc toàn bộ dòng recurrence của Event, gồm RRULE/RDATE/EXDATE. */
/** Một giá trị RDATE/EXDATE (YYYY-MM-DD, YYYYMMDD, YYYYMMDDTHHMMSS hoặc ...Z) -> YYYY-MM-DD theo giờ Việt Nam. */
export function dateOfRecurrenceValue(raw: string): string | null {
  const value = raw.trim();
  const local = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (local) return value;
  const compact = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);
  if (!compact) return null;
  const [, y, m, d, hh, mm, ss, utc] = compact;
  if (!utc || hh === undefined) return `${y}-${m}-${d}`;
  const shifted = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)) + 7 * 3_600_000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

/** Ngày của các dòng `RDATE`/`EXDATE`, kể cả dạng Google (`EXDATE;TZID=...:20261220T090000`). */
function datesOfLines(lines: string[], key: "RDATE" | "EXDATE"): string[] {
  const prefix = new RegExp(`^${key}(?:;[^:]*)?:`, "i");
  return lines
    .filter((line) => prefix.test(line))
    .flatMap((line) => line.slice(line.indexOf(":") + 1).split(","))
    .map(dateOfRecurrenceValue)
    .filter((value): value is string => value !== null);
}

export function parseRecurrenceLines(lines: string[], startDate: string): RecurrenceRule | null {
  const ruleLine = lines.find((line) => line.toUpperCase().startsWith("RRULE:"));
  const rule = ruleLine ? parseRRULE(ruleLine, startDate) : null;
  const rdates = datesOfLines(lines, "RDATE");
  const exdates = datesOfLines(lines, "EXDATE");
  if (!rule && rdates.length === 0) return null;
  return { ...(rule ?? { freq: "none", interval: 1, endType: "never" }), rdates, exdates };
}

export function toRecurrenceLines(rule: RecurrenceRule, startDate: string): string[] {
  const lines: string[] = [];
  const rrule = toRRULE(rule, startDate);
  if (rrule) lines.push(rrule);
  if (rule.rdates?.length) lines.push(`RDATE:${rule.rdates.join(",")}`);
  if (rule.exdates?.length) lines.push(`EXDATE:${rule.exdates.join(",")}`);
  return lines;
}

/** Mô tả ngắn quy tắc, VD "Mỗi 2 tuần vào T2, T4, 10 lần". */
export function describeRule(rule: RecurrenceRule, startDate: string): string {
  if (rule.freq === "none") return "Không lặp lại";
  const start = parseDateKey(startDate);
  const unit = { daily: "ngày", weekly: "tuần", monthly: "tháng", yearly: "năm" }[rule.freq];
  let text = rule.interval > 1 ? `Mỗi ${rule.interval} ${unit}` : `Hằng ${unit}`;

  if (rule.freq === "weekly" && rule.byday?.length) {
    text += " vào " + rule.byday.map((code) => WEEKDAY_SHORT[WEEKDAY_CODES.indexOf(code as WeekdayCode)] ?? code).join(", ");
  }
  if (rule.freq === "monthly") {
    text +=
      rule.monthMode === "nth"
        ? ` vào ${WEEKDAY_FULL[WEEKDAY_CODES.indexOf(monthlyWeekday(rule, start))]} ${
            rule.nth === -1 ? "cuối cùng" : `thứ ${rule.nth}`
          }`
        : ` vào ngày ${start.getDate()}`;
  }
  if (rule.endType === "date" && rule.endDate) {
    const [y, m, d] = rule.endDate.split("-");
    text += `, đến ${d}/${m}/${y}`;
  }
  if (rule.endType === "count" && rule.count) text += `, ${rule.count} lần`;
  return text;
}

/** Quy tắc có khớp ngày d không (d nằm sau hoặc bằng ngày bắt đầu). */
function matchesRule(rule: RecurrenceRule, start: Date, d: Date): boolean {
  const dayDiff = dayNumber(d) - dayNumber(start);
  switch (rule.freq) {
    case "daily":
      return dayDiff % rule.interval === 0;
    case "weekly": {
      const weeks = Math.floor((dayNumber(d) + 3) / 7) - Math.floor((dayNumber(start) + 3) / 7);
      const days = rule.byday?.length ? rule.byday : [weekdayCode(start)];
      return weeks % rule.interval === 0 && days.includes(weekdayCode(d));
    }
    case "monthly": {
      const months = (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth();
      if (months % rule.interval !== 0) return false;
      if (rule.monthMode !== "nth") return d.getDate() === start.getDate();
      if (weekdayCode(d) !== monthlyWeekday(rule, start)) return false;
      return rule.nth === -1 ? nthOfMonth(d) === -1 : Math.ceil(d.getDate() / 7) === rule.nth;
    }
    case "yearly":
      return (
        (d.getFullYear() - start.getFullYear()) % rule.interval === 0 &&
        d.getMonth() === start.getMonth() &&
        d.getDate() === start.getDate()
      );
    case "none":
      return false;
  }
}

/**
 * Các ngày xuất hiện đầu tiên (tối đa `limit`) để xem trước.
 * Không lặp thì chỉ trả về ngày bắt đầu. `toKey` là ngày cuối cần xét (bao gồm); thiếu thì
 * quét tới khi đủ `limit`, tối đa MAX_SCAN_DAYS.
 */
export function previewOccurrences(rule: RecurrenceRule, startDate: string, limit: number, toKey?: string): Date[] {
  const start = parseDateKey(startDate);
  const until = rule.endType === "date" && rule.endDate ? parseDateKey(rule.endDate) : null;
  const to = toKey ? parseDateKey(toKey) : null;
  const last = until && to ? (until < to ? until : to) : (until ?? to);
  const maxCount = rule.endType === "count" && rule.count ? rule.count : Infinity;

  const excluded = new Set(rule.exdates ?? []);
  const extra = (rule.rdates ?? [])
    .filter((date) => !excluded.has(date))
    .map(parseDateKey)
    .filter((date) => !last || date <= last);
  const out: Date[] = [];
  if (rule.freq === "none" && !excluded.has(startDate)) out.push(start);
  let found = 0;
  if (rule.freq !== "none") for (let i = 0; i < MAX_SCAN_DAYS && out.length < limit && found < maxCount; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    if (last && d > last) break;
    if (matchesRule(rule, start, d) && !excluded.has(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)) {
      found++;
      out.push(d);
    }
  }
  return [...out, ...extra]
    .sort((a, b) => a.getTime() - b.getTime())
    .filter((date, index, all) => index === 0 || date.getTime() !== all[index - 1].getTime())
    .slice(0, limit);
}

/** Khai triển các lần xuất hiện để hiển thị trong khoảng ngày đang xem. */
export function expandRecurringEvents(events: import("./calendars").CalEvent[], fromKey: string, toKey: string): import("./calendars").CalEvent[] {
  const result: import("./calendars").CalEvent[] = [];
  for (const event of events) {
    if (!event.recurrence || (event.recurrence.freq === "none" && !event.recurrence.rdates?.length)) {
      if ((event.endDate ?? event.date) >= fromKey && event.date <= toKey) result.push(event);
      continue;
    }
    const occurrences = previewOccurrences(event.recurrence, event.date, 730, toKey);
    const startDate = parseDateKey(event.date);
    const endDate = parseDateKey(event.endDate ?? event.date);
    const spanDays = Math.max(0, Math.round((Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()) - Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())) / DAY_MS));
    for (const occurrence of occurrences) {
      const key = `${occurrence.getFullYear()}-${String(occurrence.getMonth() + 1).padStart(2, "0")}-${String(occurrence.getDate()).padStart(2, "0")}`;
      if (key < fromKey || key > toKey) continue;
      const occurrenceEnd = new Date(occurrence.getFullYear(), occurrence.getMonth(), occurrence.getDate() + spanDays);
      const endKey = `${occurrenceEnd.getFullYear()}-${String(occurrenceEnd.getMonth() + 1).padStart(2, "0")}-${String(occurrenceEnd.getDate()).padStart(2, "0")}`;
      result.push({ ...event, id: key === event.date ? event.id : `${event.id}@${key}`, occurrenceOf: key === event.date ? undefined : event.id, date: key, endDate: endKey });
    }
  }
  return result;
}

/** Preset khớp đúng quy tắc (so sánh RRULE); không khớp preset nào thì là "custom". */
export function presetKeyOf(rule: RecurrenceRule | undefined, startDate: string): RecurrencePresetKey {
  if (!rule || rule.freq === "none") return "none";
  const text = toRRULE(rule, startDate);
  for (const key of ["daily", "weekly", "monthly", "yearly", "weekdays"] as const) {
    const preset = presetRule(key, startDate);
    if (preset && toRRULE(preset, startDate) === text) return key;
  }
  return "custom";
}

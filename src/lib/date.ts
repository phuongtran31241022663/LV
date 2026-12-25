export const pad = (n: number) => String(n).padStart(2, "0");

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

export function addMonths(d: Date, months: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + months, 1);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Tuần bắt đầu từ Thứ Hai (1) hoặc Chủ Nhật (0). */
export function startOfWeek(d: Date, weekStart: 0 | 1 = 1): Date {
  const day = d.getDay();
  const diff = weekStart === 1 ? (day === 0 ? -6 : 1 - day) : -day;
  return addDays(startOfDay(d), diff);
}

export function weekDays(d: Date, weekStart: 0 | 1 = 1, showWeekend = true): Date[] {
  const start = startOfWeek(d, weekStart);
  const all = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  if (showWeekend) return all;
  return all.filter((day) => day.getDay() !== 0 && day.getDay() !== 6);
}

export function monthCells(year: number, month: number, weekStart: 0 | 1 = 1): Date[] {
  const first = new Date(year, month, 1);
  const start = startOfWeek(first, weekStart);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function formatTime(minutes: number, use24h = true): string {
  const m = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (use24h) return `${pad(h)}:${pad(min)}`;
  const period = h >= 12 ? "CH" : "SA";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(min)} ${period}`;
}

export function formatDateVi(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatMonthYear(d: Date): string {
  return `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
}

export function formatRange(start: Date, end: Date): string {
  if (isSameDay(start, end)) return formatDateVi(start);
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${pad(start.getDate())}–${pad(end.getDate())}/${pad(start.getMonth() + 1)}/${start.getFullYear()}`;
  }
  return `${formatDateVi(start)} – ${formatDateVi(end)}`;
}

export const DAY_SHORT_MON = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
export const DAY_SHORT_SUN = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

export function dayLabel(d: Date): string {
  const labels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  return labels[d.getDay()];
}

export function minutesToInput(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${pad(h)}:${pad(m)}`;
}

export function inputToMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export const WEEKDAY_FULL = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
] as const;

export function weekdayFull(d: Date): string {
  return WEEKDAY_FULL[d.getDay()];
}

/** Số tuần theo ISO 8601 (tuần chứa thứ Năm đầu tiên của năm là tuần 1). */
export function isoWeekNumber(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t.getTime() - yearStart) / 86_400_000 + 1) / 7);
}

/** Thời lượng ngắn gọn: "2 tuần", "3 ngày", "15 phút". */
export function durationLabel(minutes: number): string {
  if (minutes > 0 && minutes % 10080 === 0) return `${minutes / 10080} tuần`;
  if (minutes > 0 && minutes % 1440 === 0) return `${minutes / 1440} ngày`;
  if (minutes > 0 && minutes % 60 === 0) return `${minutes / 60} giờ`;
  return `${minutes} phút`;
}

/** Mốc nhắc của Event có giờ: "Đúng giờ bắt đầu" hoặc "15 phút trước lúc bắt đầu". */
export function timedReminderLabel(m: number): string {
  return m === 0 ? "Đúng giờ bắt đầu" : `${durationLabel(m)} trước lúc bắt đầu`;
}

/**
 * Mốc nhắc cả ngày: m phút trước 00:00 ngày diễn ra.
 * VD: 900 -> "1 ngày trước lúc 09:00" (1440 - 540).
 */
export function allDayReminderLabel(m: number): string {
  if (m === 0) return "Lúc 00:00 ngày diễn ra";
  const dayOffset = Math.floor(-m / 1440); // âm hoặc 0
  const clock = minutesToInput((((-m) % 1440) + 1440) % 1440);
  if (dayOffset === -1) return `1 ngày trước lúc ${clock}`;
  return `${-dayOffset} ngày trước lúc ${clock}`;
}

/** Định dạng danh sách mốc nhắc cụ thể (VD: "1 giờ trước · 10 phút trước"). */
export function formatRemindersText(
  reminders?: number[],
  allDay?: boolean,
  use24h = true,
): string {
  if (!reminders || reminders.length === 0) return "";
  return reminders
    .map((m) => {
      if (allDay) return allDayReminderLabel(m);
      if (m === 0) return "Đúng giờ";
      if (m % 1440 === 0) return `${m / 1440} ngày trước`;
      if (m % 60 === 0) return `${m / 60} giờ trước`;
      return `${m} phút trước`;
    })
    .join(" · ");
}

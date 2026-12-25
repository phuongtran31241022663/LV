import type { RecurrenceRule } from "../lib/calendars";
import { toKey } from "../lib/date";
import { previewOccurrences } from "../lib/rrule";

/** Giới hạn số lần của một chuỗi lặp (BR-07), trùng giới hạn của Google Calendar. */
export const MAX_OCCURRENCES = 730;

/**
 * Ngày của lần lặp cuối cùng mà chuỗi còn hiện (FR-EVT-015); null nếu chuỗi không chạm
 * giới hạn trong tầm quét (ví dụ lặp hằng năm).
 */
export function seriesStopDate(rule: RecurrenceRule, startKey: string): string | null {
  const dates = previewOccurrences(rule, startKey, MAX_OCCURRENCES);
  return dates.length === MAX_OCCURRENCES ? toKey(dates[dates.length - 1]!) : null;
}

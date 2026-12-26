import { addDays, isSameDay, weekDays } from "./date";
import type { DefaultView } from "./settingsStore";

/** 1: sang kỳ sau, -1: về kỳ trước, 0: không phải thao tác chuyển kỳ. */
export function swipeDirection(dx: number, dy: number, width: number, ms: number): -1 | 0 | 1 {
  const distance = Math.abs(dx);
  if (distance < Math.abs(dy) * 1.3) return 0;
  const far = distance > width * 0.25;
  const fast = distance > 40 && distance / Math.max(1, ms) > 0.4;
  if (!far && !fast) return 0;
  return dx < 0 ? 1 : -1;
}

/** Kỳ đang xem có chứa hôm nay không; quyết định việc hiện nút "về hôm nay". */
export function isAwayFromToday(view: DefaultView, cursor: Date, today: Date, weekStart: 0 | 1): boolean {
  if (view === "day") return !isSameDay(cursor, today);
  if (view === "week") return !weekDays(cursor, weekStart, true).some((day) => isSameDay(day, today));
  if (view === "year") return cursor.getFullYear() !== today.getFullYear();
  if (view === "month") {
    return cursor.getFullYear() !== today.getFullYear() || cursor.getMonth() !== today.getMonth();
  }
  return today < cursor || today > addDays(cursor, 20);
}

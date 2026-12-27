import { addDays } from "./date";

/** Số ngày cộng thêm cho mỗi phím mũi tên: ← → một ngày, ↑ ↓ một tuần. */
const ARROW_DAYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** Ngày đang chọn sau khi bấm `key`, hoặc null nếu không phải phím mũi tên. */
export function arrowTarget(key: string, from: Date, skipWeekend = false): Date | null {
  const delta = ARROW_DAYS[key];
  if (delta === undefined) return null;
  let next = addDays(from, delta);
  while (skipWeekend && (next.getDay() === 0 || next.getDay() === 6)) next = addDays(next, Math.sign(delta));
  return next;
}

/** Không giành phím khi người dùng đang gõ, đang ở hộp thoại/menu, hoặc giữ phím bổ trợ. */
export function isArrowKeyTaken(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return true;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, textarea, select, [contenteditable="true"], [role="menu"], [role="listbox"]')) return true;
  return document.querySelector('[role="dialog"], dialog[open]') !== null;
}

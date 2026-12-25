import {
  Activity,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  Timer,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  addMonths,
  DAY_SHORT_MON,
  DAY_SHORT_SUN,
  formatMonthYear,
  isSameDay,
  monthCells,
  startOfWeek,
} from "../lib/date";
import { TONE_STYLES, type CalendarGroup } from "../lib/calendars";
import type { AppSection } from "./TopHeader";

type Props = {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  /** Màn hình hẹp: chọn mục xong tự đóng drawer. */
  closeOnSelect: boolean;
  section: AppSection;
  onSelectSection: (s: AppSection) => void;
  cursor: Date;
  today: Date;
  weekStart: 0 | 1;
  onPickDate: (d: Date) => void;
  calendars: CalendarGroup[];
  onToggleCalendar: (id: string) => void;
  taskCount: number;
  countdownCount: number;
  inProgressActivities: number;
};

/** Mỗi mục điều hướng một màu riêng (pastel theo khu vực) để thấy rõ mục đang chọn. */
const NAV: {
  id: AppSection;
  label: string;
  icon: typeof CalendarIcon;
  active: string;
  badge: string;
}[] = [
  { id: "calendar", label: "Lịch", icon: CalendarIcon, active: "bg-cal-blue-soft text-cal-blue", badge: "bg-cal-blue text-on-action" },
  { id: "tasks", label: "Công việc", icon: CheckSquare, active: "bg-cal-green-soft text-cal-green", badge: "bg-cal-green text-on-action" },
  { id: "countdown", label: "Đếm ngược", icon: Timer, active: "bg-cal-amber-soft text-cal-amber", badge: "bg-cal-amber text-on-action" },
  { id: "activity", label: "Hoạt động", icon: Activity, active: "bg-cal-pink-soft text-cal-pink", badge: "bg-cal-pink text-on-action" },
];

export function Sidebar({
  open,
  onToggle,
  onClose,
  closeOnSelect,
  section,
  onSelectSection,
  cursor,
  today,
  weekStart,
  onPickDate,
  calendars,
  onToggleCalendar,
  taskCount,
  countdownCount,
  inProgressActivities,
}: Props) {
  const [miniMonth, setMiniMonth] = useState(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  const drawerRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const cells = monthCells(miniMonth.getFullYear(), miniMonth.getMonth(), weekStart);
  const dayNames = weekStart === 1 ? DAY_SHORT_MON : DAY_SHORT_SUN;

  // Đi theo ngày đang xem khi người dùng chọn ngày ở nơi khác.
  useEffect(() => {
    setMiniMonth((current) =>
      current.getFullYear() === cursor.getFullYear() && current.getMonth() === cursor.getMonth()
        ? current
        : new Date(cursor.getFullYear(), cursor.getMonth(), 1),
    );
  }, [cursor]);

  // Drawer mobile là modal: đưa focus vào, giữ Tab trong drawer, Esc đóng và trả focus.
  useEffect(() => {
    if (!closeOnSelect) return;
    let focusTimer: number | undefined;
    if (open && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // Let the pointer activation and drawer mount settle before moving focus.
      focusTimer = window.setTimeout(
        () => {
          const closeButton = drawerRef.current?.querySelector<HTMLElement>("[data-drawer-close]");
          closeButton?.focus();
        },
        100,
      );
    }
    if (!open && wasOpenRef.current) {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
    wasOpenRef.current = open;
    if (!open) return;

    const focusables = () =>
      [...(drawerRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? [])];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        drawerRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      if (focusTimer !== undefined) window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, closeOnSelect]);

  const activeWeekStart = startOfWeek(cursor, weekStart);
  const activeWeekEnd = new Date(
    activeWeekStart.getFullYear(),
    activeWeekStart.getMonth(),
    activeWeekStart.getDate() + 6,
  );

  const badges: Partial<Record<AppSection, number>> = {
    tasks: taskCount,
    countdown: countdownCount,
    activity: inProgressActivities,
  };

  const select = (id: AppSection) => {
    onSelectSection(id);
    if (closeOnSelect) onClose();
  };

  return (
    <>
      {/* Lớp phủ: chỉ ở màn hình hẹp, mờ dần */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[var(--c-scrim)] transition-opacity duration-250 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/*
        Drawer trượt mượt (250ms):
        - màn hẹp (< lg): đặt bên phải cho thuận tay phải khi dùng điện thoại màn hình dọc.
        - màn rộng (lg+): đẩy nội dung từ bên trái, ẩn hoàn toàn khi đóng.
      */}
      <div
        inert={!open}
        className={`fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] transition-[transform,visibility,width] duration-250 ease-[var(--ease-out)] lg:static lg:right-auto lg:z-auto lg:max-w-none lg:translate-x-0 lg:overflow-hidden ${
          open ? "visible translate-x-0 lg:w-72" : "invisible translate-x-full lg:w-0"
        }`}
      >
        <aside
          ref={drawerRef}
          role={closeOnSelect ? "dialog" : undefined}
          aria-modal={closeOnSelect ? open : undefined}
          aria-label="Thanh bên"
          tabIndex={closeOnSelect ? -1 : undefined}
          className={`flex h-full w-72 max-w-[85vw] flex-col border-l border-line bg-panel transition-transform duration-250 ease-[var(--ease-out)] lg:max-w-none lg:border-l-0 lg:border-r ${
            open ? "lg:translate-x-0" : "lg:-translate-x-full"
          }`}
        >
          <div className="flex h-12 shrink-0 items-center justify-between px-3">
            <span className="px-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
              Điều hướng
            </span>

            {/* Nút đóng trên mobile/tablet */}
            <button
              type="button"
              onClick={onClose}
              data-drawer-close="true"
              aria-label="Đóng thanh bên"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Nút thu gọn trên desktop */}
            <button
              type="button"
              onClick={onToggle}
              aria-label="Đóng thanh bên"
              title="Đóng thanh bên"
              className="hidden h-9 w-9 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg lg:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
            <nav className="space-y-1" aria-label="Điều hướng chính">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const badge = badges[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => select(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-10 w-full items-center justify-between rounded-[8px] px-3 text-sm transition-colors ${
                      active
                        ? `${item.active} font-semibold`
                        : "font-medium text-fg-muted hover:bg-app hover:text-fg"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-current"
                      />
                    )}
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {badge !== undefined && badge > 0 && (
                      <span
                        className={`min-w-5 rounded-full px-2 py-1 text-center font-sans text-xs font-semibold tabular-nums ${item.badge}`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Lịch nhỏ: nổi bật ngày hôm nay, ngày đang chọn và tuần đang xem */}
            <div className="rounded-[8px] border border-cal-blue/50 bg-app p-3 shadow-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-fg">{formatMonthYear(miniMonth)}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Tháng trước"
                    onClick={() => setMiniMonth((m) => addMonths(m, -1))}
                    className="icon-btn text-fg-muted hover:bg-panel"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Tháng sau"
                    onClick={() => setMiniMonth((m) => addMonths(m, 1))}
                    className="icon-btn text-fg-muted hover:bg-panel"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center font-sans text-xs text-fg-subtle">
                {dayNames.map((d) => (
                  <div key={d} className="py-1 font-medium">
                    {d}
                  </div>
                ))}
                {cells.map((cell) => {
                  const inMonth = cell.getMonth() === miniMonth.getMonth();
                  const isToday = isSameDay(cell, today);
                  const isCursor = isSameDay(cell, cursor);
                  const inActiveWeek =
                    cell.getTime() >= activeWeekStart.getTime() &&
                    cell.getTime() <= activeWeekEnd.getTime();
                  const weekEdge = isSameDay(cell, activeWeekStart)
                    ? "rounded-l-[8px]"
                    : isSameDay(cell, activeWeekEnd)
                      ? "rounded-r-[8px]"
                      : "";
                  return (
                    <div key={cell.toISOString()} className={inActiveWeek ? `bg-cal-blue-soft ${weekEdge}` : ""}>
                      <button
                        type="button"
                        onClick={() => {
                          onPickDate(cell);
                          onSelectSection("calendar");
                        }}
                        className={`h-7 w-full rounded-[8px] text-xs tabular-nums ${
                          isCursor
                            ? "bg-cal-blue font-bold text-on-action"
                            : isToday
                              ? "bg-action font-bold text-on-action"
                              : inActiveWeek
                                ? "font-medium text-cal-blue hover:bg-cal-blue/15"
                                : inMonth
                                  ? "text-fg hover:bg-panel"
                                  : "text-fg-subtle hover:bg-panel"
                        }`}
                      >
                        {cell.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bật/ẩn lịch (FR-CAL-005): chỉ đổi hiển thị, không xóa gì */}
            {calendars.length > 0 && (
              <div role="group" aria-label="Lịch của tôi">
                <p className="px-3 pb-1 text-xs font-semibold text-fg-muted">Lịch của tôi</p>
                {calendars.map((calendar) => {
                  const shown = !calendar.hidden;
                  return (
                    <button
                      key={calendar.id}
                      type="button"
                      role="checkbox"
                      aria-checked={shown}
                      onClick={() => onToggleCalendar(calendar.id)}
                      className="flex h-9 w-full items-center gap-3 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-app pointer-coarse:h-11"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] ${
                          shown ? `${TONE_STYLES[calendar.tone].dot} text-on-action` : "border border-line-control"
                        }`}
                      >
                        {shown && <Check className="h-3 w-3" />}
                      </span>
                      <span className={`min-w-0 truncate ${shown ? "" : "text-fg-subtle"}`}>{calendar.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

import { Bell, CheckCircle2, Circle, MapPin, Repeat } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { TONE_STYLES, type CalEvent, type CalendarGroup } from "../../lib/calendars";
import {
  addDays,
  DAY_SHORT_MON,
  DAY_SHORT_SUN,
  dayLabel,
  formatDateVi,
  formatRemindersText,
  formatTime,
  fromKey,
  isSameDay,
  monthCells,
  pad,
  toKey,
  weekDays,
  weekdayFull,
} from "../../lib/date";
import type { DefaultView } from "../../lib/settingsStore";
import type { Task } from "../../lib/tasks";
import { getAdaptiveColumnWidth, layoutOverlappingIntervals } from "../../shared/calendarLayout";

const HOUR_HEIGHT = 52;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
/** Giờ (phút từ 00:00) đặt ở đầu vùng cuộn khi mở lưới theo giờ nếu tuần đang xem không có hôm nay. */
const DEFAULT_SCROLL_MINUTES = 8 * 60;

/** Vùng cuộn của lưới theo giờ: lúc mở tự cuộn tới `startMinutes`, sau đó để người dùng tự cuộn. */
function HourGridScroller({ startMinutes, children }: { startMinutes: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const initial = useRef(startMinutes);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = Math.max(0, (initial.current / 60) * HOUR_HEIGHT);
  }, []);
  return (
    <div ref={ref} className="min-h-0 flex-1 overflow-y-auto pb-20" tabIndex={0} role="region" aria-label="Lưới lịch theo giờ">
      {children}
    </div>
  );
}

type Props = {
  view: DefaultView;
  cursor: Date;
  today: Date;
  events: CalEvent[];
  tasks: Task[];
  calendars: CalendarGroup[];
  weekStart: 0 | 1;
  showWeekend: boolean;
  use24h: boolean;
  showTaskLayer: boolean;
  onSelectDate: (d: Date) => void;
  onJumpToDay: (d: Date) => void;
  onSelectEvent: (e: CalEvent) => void;
  onSelectTask: (t: Task) => void;
  onCreateAt: (dateKey: string, startMinutes?: number) => void;
  onMoveEvent: (eventId: string, newDateKey: string, newStartMinutes?: number) => void;
};

function eventCoversDay(ev: CalEvent, dateKey: string): boolean {
  if (!ev.endDate || ev.endDate <= ev.date) return ev.date === dateKey;
  return dateKey >= ev.date && dateKey <= ev.endDate;
}

export function CalendarGrid({
  view,
  cursor,
  today,
  events,
  tasks,
  calendars,
  weekStart,
  showWeekend,
  use24h,
  showTaskLayer,
  onSelectDate,
  onJumpToDay,
  onSelectEvent,
  onSelectTask,
  onCreateAt,
  onMoveEvent,
}: Props) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const calTone = (id: string) =>
    TONE_STYLES[calendars.find((c) => c.id === id)?.tone ?? "blue"];
  const parentTasks = tasks.filter((t) => !t.parentId && t.dueDate);

  if (view === "year") {
    const year = cursor.getFullYear();
    const headers = weekStart === 1 ? DAY_SHORT_MON : DAY_SHORT_SUN;
    const eventDays = new Set<string>();
    for (const ev of events) eventDays.add(ev.date);

    return (
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => {
            const cells = monthCells(year, m, weekStart);
            return (
              <div
                key={m}
                className="rounded-[8px] border border-line bg-panel p-3"
              >
                <div className="mb-2 font-display text-base font-bold text-fg">
                  Tháng {m + 1}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center font-sans text-xs font-medium text-fg-subtle">
                  {headers.map((h) => (
                    <div key={h} className="py-1">
                      {h}
                    </div>
                  ))}
                  {cells.map((cell) => {
                    const inMonth = cell.getMonth() === m;
                    const isTodayCell = isSameDay(cell, today);
                    const hasEvent = eventDays.has(toKey(cell));
                    return (
                      <button
                        key={toKey(cell)}
                        type="button"
                        onClick={() => onJumpToDay(cell)}
                        className={`relative flex h-7 flex-col items-center justify-center rounded-[6px] tabular-nums ${
                          !inMonth
                            ? "text-fg-subtle"
                            : isTodayCell
                              ? "bg-action font-bold text-on-action"
                              : "text-fg hover:bg-line/40"
                        }`}
                      >
                        <span>{cell.getDate()}</span>
                        {hasEvent && !isTodayCell && inMonth && (
                          <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-action" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (view === "month") {
    const cells = monthCells(cursor.getFullYear(), cursor.getMonth(), weekStart);
    const headers = weekStart === 1 ? DAY_SHORT_MON : DAY_SHORT_SUN;

    return (
      <div className="m-2 flex flex-1 flex-col overflow-hidden rounded-[8px] border border-action/30 bg-app sm:m-3">
        <div className="grid shrink-0 grid-cols-7 border-b border-action/25 bg-panel text-center font-sans text-xs font-semibold text-fg-muted">
          {headers.map((h) => (
            <div key={h} className="py-2">
              <span className="sm:hidden">{h}</span>
              <span className="hidden sm:inline">{h === "CN" ? "Chủ nhật" : `Thứ ${h.slice(1)}`}</span>
            </div>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto" tabIndex={0} role="region" aria-label="Lưới lịch tháng">
          <div
            className="grid grid-cols-7"
            style={{ gridAutoRows: "minmax(112px, max-content)" }}
          >
          {cells.map((cell) => {
            const key = toKey(cell);
            const inMonth = cell.getMonth() === cursor.getMonth();
            const isTodayCell = isSameDay(cell, today);
            const isSelected = isSameDay(cell, cursor);
            const dayEvents = events
              .filter((e) => eventCoversDay(e, key))
              .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
            const dayTasks = showTaskLayer
              ? parentTasks.filter((t) => t.dueDate === key)
              : [];

            return (
              <div
                key={key}
                onClick={() => onSelectDate(cell)}
                onDoubleClick={() => onCreateAt(key)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || draggingId;
                  if (id) onMoveEvent(id, key);
                  setDraggingId(null);
                }}
                className={`min-h-[96px] border-b border-r border-action/20 p-2 transition-colors ${
                  !inMonth ? "bg-panel/60 text-fg-subtle" : isSelected ? "bg-cal-blue-soft/40" : "bg-app"
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label={`Xem ngày ${formatDateVi(cell)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToDay(cell);
                    }}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-sans text-xs font-semibold tabular-nums ${
                      isTodayCell
                        ? "bg-action text-on-action"
                        : isSelected
                          ? "bg-cal-blue text-on-action"
                          : inMonth
                            ? "text-fg hover:bg-line/50"
                            : "text-fg-subtle hover:bg-line/50"
                    }`}
                  >
                    {cell.getDate()}
                  </button>
                </div>
                <div className="space-y-1">
                  {dayEvents.map((ev) => {
                    const tone = calTone(ev.calendarId);
                    const hasRepeat = Boolean(ev.recurrence && ev.recurrence.freq !== "none");
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          setDraggingId(ev.id);
                          e.dataTransfer.setData("text/plain", ev.id);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(ev);
                        }}
                        className={`flex w-full min-w-0 items-start justify-between gap-2 rounded-[6px] px-2 py-1 text-left text-xs transition-shadow hover:shadow-sm ${tone.bg} ${tone.bar}`}
                      >
                        <div className="min-w-0 flex-1">
                          <span
                            className="block min-w-0 font-semibold text-fg whitespace-normal break-words"
                            style={{ overflowWrap: "anywhere" }}
                          >
                            {ev.title}
                          </span>
                        </div>
                        {hasRepeat && (
                          <Repeat aria-label="Sự kiện lặp" className={`mt-1 h-3 w-3 shrink-0 ${tone.text}`} />
                        )}
                      </button>
                    );
                  })}
                  {dayTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTask(t);
                      }}
                      className="flex w-full min-w-0 items-start gap-1 rounded-[6px] border border-cal-amber/40 bg-cal-amber-soft/50 px-2 py-1 text-left text-xs font-medium text-cal-amber whitespace-normal break-words"
                    >
                      {t.done ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-cal-green" />
                      ) : (
                        <Circle className="h-3 w-3 shrink-0" />
                      )}
                      <span
                        className={`min-w-0 whitespace-normal break-words ${t.done ? "line-through" : ""}`}
                        style={{ overflowWrap: "anywhere" }}
                      >
                        {t.title}
                      </span>
                    </button>
                  ))}

                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    );
  }

  if (view === "schedule") {
    const start = cursor;
    const days = Array.from({ length: 21 }, (_, i) => addDays(start, i));
    const grouped = days
      .map((d) => {
        const key = toKey(d);
        const dayEvs = events
          .filter((e) => eventCoversDay(e, key))
          .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
        const dayTks = showTaskLayer ? parentTasks.filter((t) => t.dueDate === key) : [];
        return { date: d, key, dayEvs, dayTks };
      })
      .filter((g) => g.dayEvs.length > 0 || g.dayTks.length > 0);

    return (
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {grouped.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-line p-8 text-center text-sm text-fg-subtle">
            Không có sự kiện hoặc Task nào trong 21 ngày tới.
          </div>
        ) : (
          <div className="mx-auto max-w-4xl divide-y divide-line">
            {grouped.map((g) => {
              const isTodayRow = isSameDay(g.date, today);
              return (
                <div key={g.key} className="grid gap-3 py-4 first:pt-0 sm:grid-cols-[168px_1fr]">
                  {/* Cột ngày (bố cục v1) */}
                  <div className="flex items-baseline gap-2 sm:block">
                    <div
                      className={`font-display text-lg font-bold leading-tight ${
                        isTodayRow ? "text-action" : "text-fg"
                      }`}
                    >
                      {weekdayFull(g.date)}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs tabular-nums text-fg-muted">
                        {formatDateVi(g.date)}
                      </span>
                      {isTodayRow && (
                        <span className="rounded-full bg-action px-2 py-1 text-xs font-semibold text-on-action">
                          Hôm nay
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Danh sách mục (màu và thẻ của v2) */}
                  <div className="min-w-0 space-y-2">
                    {g.dayEvs.map((ev) => {
                      const tone = calTone(ev.calendarId);
                      const hasRepeat = Boolean(ev.recurrence && ev.recurrence.freq !== "none");
                      const reminderText = formatRemindersText(ev.reminders, ev.allDay, use24h);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onSelectEvent(ev)}
                          className={`relative flex w-full items-start justify-between gap-3 rounded-[8px] px-3 py-2 text-left hover:shadow-sm ${tone.bg} ${tone.bar}`}
                        >
                          {hasRepeat && (
                            <Repeat
                              aria-label="Sự kiện lặp"
                              className={`absolute top-2 right-2 h-3.5 w-3.5 ${tone.text}`}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold text-fg">{ev.title}</div>
                            {ev.location && (
                              <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-fg-muted">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">{ev.location}</span>
                              </div>
                            )}
                            {reminderText && (
                              <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-fg-subtle">
                                <Bell className="h-3 w-3 shrink-0" />
                                <span className="truncate">{reminderText}</span>
                              </div>
                            )}
                          </div>
                          <span
                            className={`shrink-0 font-sans text-xs font-semibold tabular-nums ${
                              hasRepeat ? "pr-5" : ""
                            } ${tone.text}`}
                          >
                            {ev.allDay
                              ? "Cả ngày"
                              : `${formatTime(ev.start, use24h)} – ${formatTime(ev.end, use24h)}`}
                          </span>
                        </button>
                      );
                    })}
                    {g.dayTks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTask(t)}
                        className="flex w-full items-center justify-between gap-3 rounded-[8px] border border-dashed border-line-control bg-app px-3 py-2 text-left text-sm hover:border-action"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {t.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-cal-green" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-fg-muted" />
                          )}
                          <span className={`truncate ${t.done ? "text-fg-subtle line-through" : "text-fg"}`}>
                            {t.title}
                          </span>
                        </span>
                        <span className="shrink-0 font-sans text-xs tabular-nums text-fg-subtle">
                          {t.dueTime !== null ? `Hạn ${formatTime(t.dueTime, use24h)}` : "Hạn cả ngày"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Day & Week TimeGrid (có Row Cả ngày + Row từng giờ)
  const columns =
    view === "day" ? [cursor] : weekDays(cursor, weekStart, true);
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const isWeekView = view === "week";
  const startMinutes = columns.some((col) => isSameDay(col, today)) ? Math.max(0, nowMinutes - 60) : DEFAULT_SCROLL_MINUTES;
  const adaptiveColumnWidths = isWeekView
    ? columns.map((column) => {
        const key = toKey(column);
        const dayEvents = events.filter((event) => eventCoversDay(event, key));
        const dayTasks = showTaskLayer
          ? parentTasks.filter((task) => task.dueDate === key)
          : [];
        const timedEvents = dayEvents.filter((event) => !event.allDay);
        const placements = layoutOverlappingIntervals(
          timedEvents.map((event) => ({ id: event.id, start: event.start, end: event.end })),
        );
        const concurrentLaneCount = Math.max(
          1,
          ...Array.from(placements.values(), (placement) => placement.laneCount),
        );
        return getAdaptiveColumnWidth({
          titles: [...dayEvents.map((event) => event.title), ...dayTasks.map((task) => task.title)],
          itemCount: dayEvents.length + dayTasks.length,
          concurrentLaneCount,
        });
      })
    : [];
  const gridTemplateColumns = isWeekView
    ? `56px ${adaptiveColumnWidths.map((width) => `minmax(${width}px, 1fr)`).join(" ")}`
    : "56px minmax(0, 1fr)";
  const gridContentWidth = isWeekView
    ? 56 + adaptiveColumnWidths.reduce((total, width) => total + width, 0)
    : undefined;

  return (
    <div
      className="week-grid-scrollbar m-2 flex min-h-0 flex-1 flex-col overflow-x-auto rounded-[8px] border border-action/30 bg-app sm:m-3"
      aria-label="Lịch tuần có thể cuộn ngang"
      title="Vuốt sang trái hoặc sang phải để xem các ngày"
    >
      <div
        className="flex min-h-0 flex-1 flex-col"
        style={isWeekView ? { width: "100%", minWidth: `${gridContentWidth}px` } : { width: "100%" }}
      >
      {/* Header ngày */}
      <div
        className="grid shrink-0 border-b border-action/25 bg-panel"
        style={{ gridTemplateColumns }}
      >
        <div className="border-r border-action/25 py-2 text-center font-sans text-xs font-medium text-fg-subtle">
          Giờ
        </div>
        {columns.map((col) => {
          const isTodayCol = isSameDay(col, today);
          return (
            <button
              key={toKey(col)}
              type="button"
              onClick={() => onSelectDate(col)}
              className={`flex flex-col items-center border-r border-action/20 py-2 last:border-r-0 ${
                isTodayCol ? "bg-action/8" : "hover:bg-app/60"
              }`}
            >
              <span className="font-sans text-xs font-semibold uppercase text-fg-subtle">
                {dayLabel(col)}
              </span>
              <span
                className={`mt-1 inline-flex h-7 w-7 items-center justify-center rounded-[8px] font-sans text-sm font-bold tabular-nums ${
                  isTodayCol ? "bg-action text-on-action" : "text-fg"
                }`}
              >
                {col.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row Cả ngày */}
      <div
        className="grid shrink-0 border-b border-action/25 bg-panel-soft"
        style={{ gridTemplateColumns }}
      >
        <div className="flex items-center justify-center border-r border-action/25 px-1 py-2 font-sans text-xs font-medium text-fg-subtle">
          Cả ngày
        </div>
        {columns.map((col) => {
          const key = toKey(col);
          const allDayEvs = events.filter((e) => e.allDay && eventCoversDay(e, key));
          const dayTasks = showTaskLayer
            ? parentTasks.filter((t) => t.dueDate === key && t.dueTime === null)
            : [];
          return (
            <div
              key={key}
              onClick={() => onCreateAt(key)}
              className="min-h-[34px] space-y-1 border-r border-action/20 p-1 last:border-r-0"
            >
              {allDayEvs.map((ev) => {
                const tone = calTone(ev.calendarId);
                const hasRepeat = Boolean(ev.recurrence && ev.recurrence.freq !== "none");
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEvent(ev);
                    }}
                    className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-[6px] px-2 py-1 text-left text-xs font-semibold transition-shadow hover:shadow-sm ${tone.bg} ${tone.bar}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${tone.dot}`} />
                      <span className="min-w-0 text-fg whitespace-normal break-words" style={{ overflowWrap: "anywhere" }}>
                        {ev.title}
                      </span>
                    </span>
                    {hasRepeat && (
                      <Repeat aria-label="Sự kiện lặp" className={`h-3 w-3 shrink-0 ${tone.text}`} />
                    )}
                  </button>
                );
              })}
              {dayTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTask(t);
                  }}
                  className="flex w-full min-w-0 items-start gap-1 rounded-[6px] border border-cal-amber/40 bg-cal-amber-soft/50 px-2 py-1 text-left text-xs font-medium text-cal-amber whitespace-normal break-words"
                >
                  <span className={`min-w-0 whitespace-normal break-words ${t.done ? "line-through" : ""}`} style={{ overflowWrap: "anywhere" }}>{t.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {/* Lưới từng giờ */}
      <HourGridScroller startMinutes={startMinutes}>
        <div
          className="relative grid"
          style={{
            gridTemplateColumns,
            height: HOUR_HEIGHT * 24,
          }}
        >
          {/* Cột giờ */}
          <div className="relative border-r border-action/25 bg-panel/40">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: HOUR_HEIGHT }}
                className="relative pr-2 text-right font-sans text-xs font-medium tabular-nums text-fg-subtle"
              >
                <span className={h === 0 ? "relative top-0.5" : "-top-2 relative"}>{pad(h)}:00</span>
              </div>
            ))}
          </div>

          {/* Cột các ngày */}
          {columns.map((col) => {
            const key = toKey(col);
            const isTodayCol = isSameDay(col, today);
            const timedEvs = events
              .filter((e) => !e.allDay && eventCoversDay(e, key))
              .sort((a, b) => a.start - b.start);
            const eventPlacements = layoutOverlappingIntervals(
              timedEvs.map((event) => ({ id: event.id, start: event.start, end: event.end })),
            );
            const timedTasks = showTaskLayer
              ? parentTasks.filter((t) => t.dueDate === key && t.dueTime !== null)
              : [];

            return (
              <div
                key={key}
                className={`relative border-r border-action/20 last:border-r-0 ${
                  isTodayCol ? "bg-action/[0.03]" : ""
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  const snapped = Math.max(
                    0,
                    Math.min(23 * 60 + 30, Math.round((y / HOUR_HEIGHT) * 60 / 30) * 30),
                  );
                  const id = e.dataTransfer.getData("text/plain") || draggingId;
                  if (id) onMoveEvent(id, key, snapped);
                  setDraggingId(null);
                }}
              >
                {HOURS.map((h) => (
                  <div
                    key={h}
                    style={{ height: HOUR_HEIGHT }}
                    onClick={() => onCreateAt(key, h * 60)}
                    className="border-b border-line/60 hover:bg-panel/40"
                  />
                ))}

                {/* Đường chỉ giờ hiện tại */}
                {isTodayCol && (
                  <div
                    style={{ top: (nowMinutes / 60) * HOUR_HEIGHT }}
                    className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                  >
                    <span className="h-2 w-2 -translate-x-1 rounded-full bg-alert" />
                    <span className="h-0.5 flex-1 bg-alert" />
                  </div>
                )}

                {/* Các Event có giờ */}
                {timedEvs.map((ev) => {
                  const tone = calTone(ev.calendarId);
                  const top = (ev.start / 60) * HOUR_HEIGHT;
                  const duration = Math.max(1, ev.end - ev.start);
                  const height = Math.max(28, (duration / 60) * HOUR_HEIGHT);
                  const placement = eventPlacements.get(ev.id) ?? { lane: 0, laneCount: 1 };
                  const laneWidth = 100 / placement.laneCount;
                  const hasRepeat = Boolean(ev.recurrence && ev.recurrence.freq !== "none");
                  const isCompact = height < 44;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(ev.id);
                        e.dataTransfer.setData("text/plain", ev.id);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(ev);
                      }}
                      style={{
                        top,
                        height,
                        left: `calc(${placement.lane * laneWidth}% + 3px)`,
                        width: `calc(${laneWidth}% - 6px)`,
                      }}
                      className={`absolute z-10 flex min-w-0 flex-col overflow-hidden rounded-[8px] px-3 py-2 text-left shadow-xs transition-shadow ${tone.bg} ${tone.bar} hover:z-20 hover:shadow-md hover:ring-1 hover:ring-action/40`}
                    >
                      <div className="flex w-full min-w-0 items-start justify-between gap-2">
                        <div
                          className={`min-w-0 flex-1 text-xs font-semibold leading-snug text-fg ${
                            isCompact ? "truncate" : "line-clamp-2"
                          }`}
                        >
                          {ev.title}
                        </div>
                        {hasRepeat && (
                          <Repeat
                            aria-label="Sự kiện lặp"
                            className={`mt-1 h-3 w-3 shrink-0 ${tone.text}`}
                          />
                        )}
                      </div>

                      {!isCompact && ev.location && height >= 60 && (
                        <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-fg-muted">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </div>
                      )}

                      {!isCompact && (
                        <div className={`mt-auto pt-1 font-sans text-xs font-semibold tabular-nums ${tone.text}`}>
                          {formatTime(ev.start, use24h)} – {formatTime(ev.end, use24h)}
                        </div>
                      )}
                    </button>
                  );
                })}

                {/* Task có giờ (nếu bật Lớp Task) */}
                {timedTasks.map((t) => {
                  const top = ((t.dueTime ?? 0) / 60) * HOUR_HEIGHT;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTask(t);
                      }}
                      style={{ top, left: 4, right: 4 }}
                      className="absolute z-10 flex min-w-0 items-center justify-between gap-2 rounded-[6px] border border-cal-amber/45 bg-cal-amber-soft/80 px-2 py-1 text-left text-xs font-medium text-cal-amber shadow-xs transition-shadow hover:z-20 hover:shadow-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {t.done ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-cal-green" />
                        ) : (
                          <Circle className="h-3 w-3 shrink-0" />
                        )}
                        <span className={`truncate ${t.done ? "line-through opacity-60" : ""}`}>
                          {t.title}
                        </span>
                      </span>
                      {t.dueTime !== null && (
                        <span className="shrink-0 font-sans text-xs font-semibold tabular-nums opacity-85">
                          {formatTime(t.dueTime, use24h)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </HourGridScroller>
      </div>
    </div>
  );
}

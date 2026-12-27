import { useEffect, useRef, useState, type DragEvent } from "react";
import type { CalEvent, CalendarGroup } from "../../lib/calendars";
import { formatDateVi, formatRemindersText, formatTime, isoWeekNumber, isSameDay, pad, toKey, weekDays, weekdayFull } from "../../lib/date";
import type { Task } from "../../lib/tasks";
import "./WeekTable.css";

/** Các giờ luôn hiện; tự nới thêm nếu có mục nằm ngoài khoảng này. */
const FIRST_HOUR = 6;
const LAST_HOUR = 22;
export function useFitZoom(minWidth: number) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setZoom(Math.min(1, entry.contentRect.width / minWidth)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [minWidth]);
  return { wrapRef, zoom };
}

/** Màn hình hẹp hơn mức này thì thu nhỏ cả bảng cho vừa bề ngang. */
const MIN_TABLE_WIDTH = 900;

type Item = { from: number; to: number; start: number } & ({ event: CalEvent } | { task: Task });
type Block = { from: number; to: number; items: Item[] };

type Props = {
  cursor: Date;
  today: Date;
  events: CalEvent[];
  tasks: Task[];
  calendars: CalendarGroup[];
  weekStart: 0 | 1;
  showWeekend: boolean;
  use24h: boolean;
  onSelectDate: (d: Date) => void;
  onSelectEvent: (e: CalEvent) => void;
  onSelectTask: (t: Task) => void;
  onCreateAt: (dateKey: string, startMinutes?: number) => void;
  onMoveEvent: (eventId: string, newDateKey: string, newStartMinutes?: number) => void;
  flat?: boolean;
};

function coversDay(ev: CalEvent, key: string): boolean {
  if (!ev.endDate || ev.endDate <= ev.date) return ev.date === key;
  return key >= ev.date && key <= ev.endDate;
}

/** Gộp các mục trùng hàng giờ vào chung một ô, để rowSpan không chồng lên nhau. */
function toBlocks(items: Item[]): Block[] {
  const blocks: Block[] = [];
  for (const item of [...items].sort((a, b) => a.start - b.start)) {
    const last = blocks[blocks.length - 1];
    if (last && item.from < last.to) {
      last.to = Math.max(last.to, item.to);
      last.items.push(item);
    } else {
      blocks.push({ from: item.from, to: item.to, items: [item] });
    }
  }
  return blocks;
}

export function WeekTable({
  cursor, today, events, tasks, calendars, weekStart, showWeekend, use24h,
  onSelectDate, onSelectEvent, onSelectTask, onCreateAt, onMoveEvent, flat = false,
}: Props) {
  const days = weekDays(cursor, weekStart, true).filter((date) =>
    showWeekend || (date.getDay() !== 0 && date.getDay() !== 6),
  );
  const { wrapRef, zoom } = useFitZoom(flat ? 1 : MIN_TABLE_WIDTH);

  const columns = days.map((date) => {
    const key = toKey(date);
    const dayEvents = events.filter((e) => coversDay(e, key));
    const dayTasks = tasks.filter((t) => t.dueDate === key);
    const timed: Item[] = [
      ...dayEvents.filter((e) => !e.allDay).map((event) => {
        const from = Math.floor(event.start / 60);
        return { event, start: event.start, from, to: Math.min(24, Math.max(from + 1, Math.ceil(event.end / 60))) };
      }),
      ...dayTasks.filter((t) => t.dueTime !== null).map((task) => {
        const start = task.dueTime ?? 0;
        const from = Math.floor(start / 60);
        return { task, start, from, to: from + 1 };
      }),
    ];
    return {
      date,
      key,
      allDayEvents: dayEvents.filter((e) => e.allDay),
      allDayTasks: dayTasks.filter((t) => t.dueTime === null),
      blocks: toBlocks(timed),
    };
  });

  const firstHour = Math.min(FIRST_HOUR, ...columns.flatMap((c) => c.blocks.map((b) => b.from)));
  const lastHour = Math.max(LAST_HOUR + 1, ...columns.flatMap((c) => c.blocks.map((b) => b.to)));
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);

  const dropHandlers = (key: string, from?: number, span = 1) => ({
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent<HTMLTableCellElement>) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/plain");
      if (!id) return;
      if (from === undefined) return onMoveEvent(id, key);
      const rect = e.currentTarget.getBoundingClientRect();
      const offset = Math.round(((e.clientY - rect.top) / rect.height) * span * 2) * 30;
      onMoveEvent(id, key, Math.max(0, Math.min(23 * 60 + 30, from * 60 + offset)));
    },
  });

  const renderEvent = (ev: CalEvent) => {
    const calendar = calendars.find((c) => c.id === ev.calendarId);
    const reminders = formatRemindersText(ev.reminders, ev.allDay, use24h);
    return (
      <button
        key={ev.id}
        type="button"
        className="wt-item"
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/plain", ev.id)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEvent(ev);
        }}
      >
        {ev.location && <span className="wt-location">{ev.location}</span>}
        <span className="wt-title">{ev.title}</span>
        {calendar && <span className="wt-info">Lịch: {calendar.name}</span>}
        <span className="wt-info">
          Giờ: {ev.allDay ? "Cả ngày" : `${formatTime(ev.start, use24h)} → ${formatTime(ev.end, use24h)}`}
        </span>
        {reminders && <span className="wt-reminder">Nhắc: {reminders}</span>}
        {ev.recurrence && ev.recurrence.freq !== "none" && <span className="wt-repeat">Sự kiện lặp</span>}
        {ev.note && <span className="wt-note">Ghi chú: {ev.note}</span>}
      </button>
    );
  };

  const renderTask = (task: Task) => (
    <button
      key={task.id}
      type="button"
      className="wt-item"
      onClick={(e) => {
        e.stopPropagation();
        onSelectTask(task);
      }}
    >
      <span className={`wt-title wt-task${task.done ? " wt-done" : ""}`}>{task.title}</span>
      <span className="wt-info">
        {task.dueTime === null ? "Hạn cả ngày" : `Hạn: ${formatTime(task.dueTime, use24h)}`}
      </span>
      <span className="wt-repeat">{task.done ? "Công việc đã xong" : "Công việc"}</span>
    </button>
  );

  return (
    <div ref={wrapRef} className={flat ? "wt-wrap wt-flat" : "wt-wrap"} tabIndex={0} role="region" aria-label="Lịch tuần">
      <div className="wt-page" style={{ zoom }}>
        <div className="wt-caption">
          Tuần {isoWeekNumber(days[0])}: từ ngày {formatDateVi(days[0])} đến ngày {formatDateVi(days[days.length - 1])}
        </div>
        <table className="wt-table">
          <thead>
            <tr>
              <th scope="col">Giờ</th>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={[isSameDay(c.date, today) && "wt-today", isSameDay(c.date, cursor) && "wt-selected"].filter(Boolean).join(" ") || undefined}>
                  <button type="button" onClick={() => onSelectDate(c.date)}>
                    {flat ? (c.date.getDay() === 0 ? "CN" : `T${c.date.getDay() + 1}`) : weekdayFull(c.date)}
                    <small>{flat ? c.date.getDate() : `${pad(c.date.getDate())}/${pad(c.date.getMonth() + 1)}`}</small>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Cả ngày</th>
              {columns.map((c) => (
                <td key={c.key} onClick={() => onCreateAt(c.key)} {...dropHandlers(c.key)}>
                  {c.allDayEvents.map(renderEvent)}
                  {c.allDayTasks.map(renderTask)}
                </td>
              ))}
            </tr>
            {hours.map((hour) => (
              <tr key={hour}>
                <th scope="row">{pad(hour)}:00</th>
                {columns.map((c) => {
                  const block = c.blocks.find((b) => hour >= b.from && hour < b.to);
                  if (block && hour > block.from) return null; // đã được rowSpan phía trên che
                  const span = block ? block.to - block.from : 1;
                  return (
                    <td
                      key={c.key}
                      rowSpan={span}
                      onClick={() => onCreateAt(c.key, hour * 60)}
                      {...dropHandlers(c.key, hour, span)}
                    >
                      {block?.items.map((item) => ("event" in item ? renderEvent(item.event) : renderTask(item.task)))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

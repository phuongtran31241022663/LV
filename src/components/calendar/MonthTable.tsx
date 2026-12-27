import type { CalEvent } from "../../lib/calendars";
import { DAY_SHORT_MON, DAY_SHORT_SUN, formatDateVi, formatTime, isSameDay, monthCells, toKey } from "../../lib/date";
import type { Task } from "../../lib/tasks";
import { useFitZoom } from "./WeekTable";
import "./WeekTable.css";

const toWeeks = (cells: Date[]) => Array.from({ length: 6 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

function coversDay(ev: CalEvent, key: string): boolean {
  if (!ev.endDate || ev.endDate <= ev.date) return ev.date === key;
  return key >= ev.date && key <= ev.endDate;
}

type MonthProps = {
  cursor: Date;
  today: Date;
  events: CalEvent[];
  tasks: Task[];
  weekStart: 0 | 1;
  use24h: boolean;
  onSelectDate: (d: Date) => void;
  onJumpToDay: (d: Date) => void;
  onSelectEvent: (e: CalEvent) => void;
  onSelectTask: (t: Task) => void;
  onCreateAt: (dateKey: string) => void;
  onMoveEvent: (eventId: string, newDateKey: string) => void;
  flat?: boolean;
};

export function MonthTable({
  cursor, today, events, tasks, weekStart, use24h,
  onSelectDate, onJumpToDay, onSelectEvent, onSelectTask, onCreateAt, onMoveEvent, flat = false,
}: MonthProps) {
  const { wrapRef, zoom } = useFitZoom(flat ? 1 : 900);
  const weeks = toWeeks(monthCells(cursor.getFullYear(), cursor.getMonth(), weekStart));

  return (
    <div ref={wrapRef} className={flat ? "wt-wrap wt-flat" : "wt-wrap"} tabIndex={0} role="region" aria-label="Lịch tháng">
      <div className="wt-page" style={{ zoom }}>
        <div className="wt-caption">Tháng {cursor.getMonth() + 1} năm {cursor.getFullYear()}</div>
        <table className="wt-table wt-month">
          <thead>
            <tr>
              {(weekStart === 1 ? DAY_SHORT_MON : DAY_SHORT_SUN).map((h) => (
                <th key={h} scope="col">{flat ? h : h === "CN" ? "Chủ nhật" : `Thứ ${h.slice(1)}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={toKey(week[0])}>
                {week.map((date) => {
                  const key = toKey(date);
                  const dayEvents = events
                    .filter((e) => coversDay(e, key))
                    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
                  const classes = [
                    date.getMonth() !== cursor.getMonth() && "wt-outside",
                    isSameDay(date, today) && "wt-today",
                    isSameDay(date, cursor) && "wt-selected",
                  ].filter(Boolean).join(" ");
                  return (
                    <td
                      key={key}
                      className={classes}
                      onClick={() => onSelectDate(date)}
                      onDoubleClick={() => onCreateAt(key)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData("text/plain");
                        if (id) onMoveEvent(id, key);
                      }}
                    >
                      <button
                        type="button"
                        className="wt-date"
                        aria-label={`Xem ngày ${formatDateVi(date)}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToDay(date);
                        }}
                      >
                        {date.getDate()}
                      </button>
                      {dayEvents.map((ev) => (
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
                          <span className="wt-title">{ev.title}</span>
                          <span className="wt-info">
                            {ev.allDay ? "Cả ngày" : `${formatTime(ev.start, use24h)} → ${formatTime(ev.end, use24h)}`}
                          </span>
                          {ev.location && <span className="wt-location">{ev.location}</span>}
                        </button>
                      ))}
                      {tasks.filter((t) => t.dueDate === key).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="wt-item"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTask(t);
                          }}
                        >
                          <span className={`wt-title wt-task${t.done ? " wt-done" : ""}`}>{t.title}</span>
                        </button>
                      ))}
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

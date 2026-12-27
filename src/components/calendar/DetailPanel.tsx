import { useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import { TONE_STYLES, type CalEvent, type CalendarGroup } from "../../lib/calendars";
import { dayLabel, formatDateVi, formatRemindersText, formatTime, fromKey, toKey } from "../../lib/date";
import { describeRule } from "../../lib/rrule";
import { getTaskStatus, type Task } from "../../lib/tasks";

export type CalendarSelectedItem =
  | { kind: "event"; event: CalEvent }
  | { kind: "task"; taskId: string };

export type DetailPanelProps = {
  date: Date;
  events: CalEvent[];
  tasks: Task[];
  calendars: CalendarGroup[];
  use24h: boolean;
  now: number;
  selectedItem: CalendarSelectedItem | null;
  onClearSelectedItem: () => void;
  onStepDay: (direction: -1 | 1) => void;
  onSelectEvent: (e: CalEvent) => void;
  onSelectTask: (t: Task) => void;
  onEditEvent: (e: CalEvent) => void;
  onDeleteEvent: (e: CalEvent) => void;
  onEditTask: (t: Task) => void;
  onDeleteTask: (t: Task) => void;
  onToggleTask: (id: string) => void;
  onCreateEventOnDate: (dateKey: string) => void;
  onClose: () => void;
};

function EventDetailView({
  event,
  calendars,
  use24h,
  onBack,
  onEdit,
  onDelete,
  onClose,
}: {
  event: CalEvent;
  calendars: CalendarGroup[];
  use24h: boolean;
  onBack?: () => void;
  onEdit: (e: CalEvent) => void;
  onDelete: (e: CalEvent) => void;
  onClose: () => void;
}) {
  const cal = calendars.find((c) => c.id === event.calendarId) ?? calendars[0];
  const tone = TONE_STYLES[cal?.tone ?? "blue"];
  const hasRepeat = Boolean(event.recurrence && event.recurrence.freq !== "none");
  const reminderText = formatRemindersText(event.reminders, event.allDay, use24h);
  const dateText =
    event.allDay && event.endDate && event.endDate !== event.date
      ? `${formatDateVi(fromKey(event.date))} – ${formatDateVi(fromKey(event.endDate))}`
      : formatDateVi(fromKey(event.date));

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-3 py-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại chi tiết ngày"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span className="px-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Chi tiết sự kiện
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {cal && (
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${tone.bg} ${tone.text}`}
              >
                <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                {cal.name}
              </span>
            )}
            {hasRepeat && (
              <span className="inline-flex items-center gap-1 rounded-full bg-app px-2 py-1 text-xs font-medium text-fg-muted ring-1 ring-inset ring-line">
                <Repeat className="h-3 w-3" />
                Lặp lại
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display text-xl font-bold text-fg">{event.title}</h3>
        </div>

        <div className="space-y-3 rounded-[8px] border border-line bg-app p-3 text-xs">
          <div className="flex items-start gap-2">
            <CalendarIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-fg-subtle" />
            <div>
              <div className="font-medium text-fg">{dateText}</div>
              <div className="mt-1 text-fg-muted tabular-nums">
                {event.allDay
                  ? "Cả ngày"
                  : `${formatTime(event.start, use24h)} – ${formatTime(event.end, use24h)}`}
              </div>
            </div>
          </div>

          {event.location && (
            <div className="flex items-start gap-2 border-t border-line pt-3">
              <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-fg-subtle" />
              <span className="text-fg">{event.location}</span>
            </div>
          )}

          {hasRepeat && event.recurrence && (
            <div className="flex items-start gap-2 border-t border-line pt-3">
              <Repeat className="mt-1 h-3.5 w-3.5 shrink-0 text-fg-subtle" />
              <span className="text-fg">{describeRule(event.recurrence, event.date)}</span>
            </div>
          )}

          {reminderText && (
            <div className="flex items-start gap-2 border-t border-line pt-3">
              <Bell className="mt-1 h-3.5 w-3.5 shrink-0 text-fg-subtle" />
              <span className="text-fg">{reminderText}</span>
            </div>
          )}
        </div>

        {event.note && (
          <div className="rounded-[8px] border border-line bg-app p-3">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
              Ghi chú
            </div>
            <p className="whitespace-pre-wrap text-sm text-fg-muted">{event.note}</p>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-[8px] border border-line-control bg-app py-2 text-xs font-semibold text-fg hover:bg-line/40"
          >
            <Pencil className="h-3.5 w-3.5" />
            Chỉnh sửa
          </button>
          <button
            type="button"
            onClick={() => onDelete(event)}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-alert/30 bg-alert/10 px-3 py-2 text-xs font-semibold text-alert hover:bg-alert/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa
          </button>
        </div>
      </div>
    </>
  );
}

function TaskDetailView({
  task,
  subtasks,
  use24h,
  now,
  onBack,
  onToggleTask,
  onEdit,
  onDelete,
  onClose,
}: {
  task: Task;
  subtasks: Task[];
  use24h: boolean;
  now: number;
  onBack?: () => void;
  onToggleTask: (id: string) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onClose: () => void;
}) {
  const status = getTaskStatus(task, now);
  const tone = TONE_STYLES[task.color ?? "blue"];

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-3 py-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại chi tiết ngày"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span className="px-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Chi tiết công việc
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {status === "completed" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-cal-green-soft px-2 py-1 text-xs font-semibold text-cal-green">
                <CheckCircle2 className="h-3 w-3" />
                Đã xong
              </span>
            ) : status === "overdue" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-alert/15 px-2 py-1 text-xs font-semibold text-alert">
                <AlertCircle className="h-3 w-3" />
                Quá hạn
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-app px-2 py-1 text-xs font-medium text-fg-muted ring-1 ring-inset ring-line">
                <Circle className="h-3 w-3" />
                Chưa xong
              </span>
            )}
            {task.color && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${tone.bg} ${tone.text}`}>
                <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
              </span>
            )}
            {task.important && (
              <span className="rounded-full bg-cal-amber-soft px-2 py-1 text-xs font-semibold text-cal-amber">
                Quan trọng
              </span>
            )}
            {task.urgent && (
              <span className="rounded-full bg-alert/15 px-2 py-1 text-xs font-semibold text-alert">
                Khẩn cấp
              </span>
            )}
          </div>
          <h3
            className={`mt-2 font-display text-xl font-bold ${
              task.done ? "text-fg-subtle line-through" : "text-fg"
            }`}
          >
            {task.title}
          </h3>
          {task.note && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-fg-muted">{task.note}</p>
          )}
        </div>

        <div className="space-y-2 rounded-[8px] border border-line bg-app p-3 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-fg-subtle">Hạn hoàn thành</span>
            <span className="font-medium text-fg tabular-nums">
              {task.dueDate
                ? `${formatDateVi(fromKey(task.dueDate))}${
                    task.dueTime !== null
                      ? ` ${formatTime(task.dueTime, use24h)}`
                      : " (Cả ngày)"
                  }`
                : "Không có"}
            </span>
          </div>
        </div>

        {subtasks.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
              Công việc con ({subtasks.filter((s) => s.done).length}/{subtasks.length})
            </div>
            <div className="space-y-1">
              {subtasks.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onToggleTask(sub.id)}
                  className="flex w-full items-center gap-2 rounded-[8px] border border-line-control bg-app px-3 py-2 text-left text-xs hover:bg-line/30"
                >
                  {sub.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cal-green" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                  )}
                  <span className={sub.done ? "text-fg-subtle line-through" : "text-fg"}>
                    {sub.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onToggleTask(task.id)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-action py-2 text-xs font-semibold text-on-action hover:bg-action-hover"
          >
            {task.done ? <Circle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            {task.done ? "Bỏ xong" : "Hoàn thành"}
          </button>
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-line-control bg-app px-3 py-2 text-xs font-semibold text-fg hover:bg-line/40"
          >
            <Pencil className="h-3.5 w-3.5" />
            Sửa
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label="Xóa công việc"
            className="inline-flex items-center justify-center rounded-[8px] border border-alert/30 bg-alert/10 px-3 py-2 text-xs font-semibold text-alert hover:bg-alert/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </>
  );
}

function DetailPanelContent(props: DetailPanelProps) {
  const {
    date,
    events,
    tasks,
    calendars,
    use24h,
    now,
    selectedItem,
    onClearSelectedItem,
    onStepDay,
    onSelectEvent,
    onSelectTask,
    onEditEvent,
    onDeleteEvent,
    onEditTask,
    onDeleteTask,
    onToggleTask,
    onCreateEventOnDate,
    onClose,
  } = props;

  if (selectedItem?.kind === "event") {
    return (
      <EventDetailView
        event={selectedItem.event}
        calendars={calendars}
        use24h={use24h}
        onBack={onClearSelectedItem}
        onEdit={onEditEvent}
        onDelete={onDeleteEvent}
        onClose={onClose}
      />
    );
  }

  if (selectedItem?.kind === "task") {
    const task = tasks.find((t) => t.id === selectedItem.taskId);
    if (task) {
      const subtasks = tasks.filter((t) => t.parentId === task.id);
      return (
        <TaskDetailView
          task={task}
          subtasks={subtasks}
          use24h={use24h}
          now={now}
          onBack={onClearSelectedItem}
          onToggleTask={onToggleTask}
          onEdit={onEditTask}
          onDelete={onDeleteTask}
          onClose={onClose}
        />
      );
    }
  }

  const key = toKey(date);
  const dayEvents = events
    .filter((e) => e.date === key)
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
  const dayTasks = tasks.filter((t) => !t.parentId && t.dueDate === key);

  return (
    <>
      <div className="flex items-center justify-between gap-1 border-b border-line px-2 py-3">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={() => onStepDay(-1)}
            aria-label="Ngày trước"
            className="inline-flex h-9 w-7 shrink-0 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-action pointer-coarse:h-11 pointer-coarse:w-9"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <div className="text-xs font-medium text-fg-subtle">{dayLabel(date)}</div>
            <div className="font-display text-lg font-bold tabular-nums text-fg">{formatDateVi(date)}</div>
          </div>
          <button
            type="button"
            onClick={() => onStepDay(1)}
            aria-label="Ngày sau"
            className="inline-flex h-9 w-7 shrink-0 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-action pointer-coarse:h-11 pointer-coarse:w-9"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onCreateEventOnDate(key)}
            title="Thêm sự kiện vào ngày này"
            aria-label="Thêm sự kiện vào ngày này"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-action text-on-action hover:bg-action-hover"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết ngày"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-fg-muted hover:bg-app hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Sự kiện ({dayEvents.length})
          </h3>
          {dayEvents.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-line p-3 text-xs text-fg-subtle">
              Không có sự kiện trong ngày.
            </p>
          ) : (
            <div className="space-y-2">
              {dayEvents.map((ev) => {
                const cal = calendars.find((c) => c.id === ev.calendarId) ?? calendars[0];
                const tone = TONE_STYLES[cal?.tone ?? "blue"];
                const hasRepeat = Boolean(ev.recurrence && ev.recurrence.freq !== "none");
                const reminderText = formatRemindersText(ev.reminders, ev.allDay, use24h);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className={`relative w-full rounded-[8px] p-3 text-left ${tone.bg} ${tone.bar} hover:opacity-90`}
                  >
                    {hasRepeat && (
                      <Repeat
                        aria-label="Sự kiện lặp"
                        className={`absolute top-2.5 right-2.5 h-3.5 w-3.5 ${tone.text}`}
                      />
                    )}
                    <div className={`flex items-start justify-between gap-2 ${hasRepeat ? "pr-5" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-fg">{ev.title}</div>
                        {ev.location && (
                          <div className="mt-1 flex items-center gap-1 text-xs text-fg-muted">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        )}
                      </div>
                      <div className={`shrink-0 text-xs font-semibold tabular-nums ${tone.text}`}>
                        {ev.allDay
                          ? "Cả ngày"
                          : `${formatTime(ev.start, use24h)} – ${formatTime(ev.end, use24h)}`}
                      </div>
                    </div>
                    {reminderText && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-fg-subtle">
                        <Bell className="h-3 w-3 shrink-0" />
                        <span className="truncate">{reminderText}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Công việc đến hạn ({dayTasks.length})
          </h3>
          {dayTasks.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-line p-3 text-xs text-fg-subtle">
              Hôm nay không có công việc đến hạn.
            </p>
          ) : (
            <div className="space-y-2">
              {dayTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-2 rounded-[8px] border border-line bg-app p-2"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTask(t)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div
                      className={`truncate text-sm font-medium ${
                        t.done ? "text-fg-subtle line-through" : "text-fg"
                      }`}
                    >
                      {t.title}
                    </div>
                    {t.dueTime !== null && (
                      <div className="mt-1 flex items-center gap-1 text-xs text-fg-subtle tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatTime(t.dueTime, use24h)}
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTask(t.id)}
                    aria-label={t.done ? "Bỏ hoàn thành" : "Đánh dấu hoàn thành"}
                    className="mt-1 shrink-0 text-fg-muted hover:text-action"
                  >
                    {t.done ? (
                      <CheckCircle2 className="h-4 w-4 text-cal-green" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export function DetailPanel(props: DetailPanelProps) {
  return (
    <aside
      id="calendar-day-details"
      aria-label="Chi tiết"
      className="flex min-h-0 w-72 shrink-0 flex-col border-l border-line bg-panel"
    >
      <DetailPanelContent {...props} />
    </aside>
  );
}

export function DetailPanelDrawer(props: DetailPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id="calendar-day-details"
      aria-label={`Chi tiết ngày ${formatDateVi(props.date)}`}
      onClose={props.onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-y-0 right-0 m-0 h-dvh max-h-none w-[min(22rem,90vw)] max-w-none rounded-l-[8px] rounded-r-none border border-line bg-panel p-0 text-fg shadow-xl backdrop:bg-fg/40"
    >
      <div className="flex h-full flex-col">
        <DetailPanelContent {...props} />
      </div>
    </dialog>
  );
}

export function ItemDetailDrawer({
  item,
  tasks,
  calendars,
  use24h,
  now,
  onEditEvent,
  onDeleteEvent,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onClose,
}: {
  item: CalendarSelectedItem;
  tasks: Task[];
  calendars: CalendarGroup[];
  use24h: boolean;
  now: number;
  onEditEvent: (e: CalEvent) => void;
  onDeleteEvent: (e: CalEvent) => void;
  onEditTask: (t: Task) => void;
  onDeleteTask: (t: Task) => void;
  onToggleTask: (id: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const task = item.kind === "task" ? tasks.find((t) => t.id === item.taskId) ?? null : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  if (item.kind === "task" && !task) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label={item.kind === "event" ? `Chi tiết sự kiện ${item.event.title}` : `Chi tiết công việc ${task?.title ?? ""}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-y-0 right-0 m-0 h-dvh max-h-none w-[min(22rem,90vw)] max-w-none rounded-l-[8px] rounded-r-none border border-line bg-panel p-0 text-fg shadow-xl backdrop:bg-fg/40"
    >
      <div className="flex h-full flex-col">
        {item.kind === "event" ? (
          <EventDetailView
            event={item.event}
            calendars={calendars}
            use24h={use24h}
            onEdit={onEditEvent}
            onDelete={onDeleteEvent}
            onClose={onClose}
          />
        ) : (
          task && (
            <TaskDetailView
              task={task}
              subtasks={tasks.filter((t) => t.parentId === task.id)}
              use24h={use24h}
              now={now}
              onToggleTask={onToggleTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onClose={onClose}
            />
          )
        )}
      </div>
    </dialog>
  );
}

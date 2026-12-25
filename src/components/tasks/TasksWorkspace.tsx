import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Flame,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { TONE_STYLES } from "../../lib/calendars";
import { remainingText, taskDeadline } from "../../lib/countdown";
import { formatDateVi, formatTime, fromKey } from "../../lib/date";
import {
  getTaskQuadrant,
  getTaskStatus,
  QUADRANTS,
  subtaskProgress,
  TASK_VIEWS,
  type Task,
  type TaskInput,
  type TaskView,
} from "../../lib/tasks";

type FilterMode = "all" | "incomplete" | "overdue" | "completed";

function TaskDetailDrawer({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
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
      aria-label={`Chi tiết công việc ${title}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-y-0 right-0 m-0 h-dvh max-h-none w-[min(22rem,90vw)] max-w-none rounded-l-[8px] rounded-r-none border border-line bg-panel p-0 text-fg shadow-xl backdrop:bg-fg/40"
    >
      <div className="flex h-full flex-col">{children}</div>
    </dialog>
  );
}

export function TasksWorkspace({
  tasks,
  taskView,
  now,
  use24h,
  isDesktop = true,
  selectedTaskId,
  onSelectTaskId,
  onChangeTaskView,
  onCreateTask,
  onEditTask,
  onToggleTask,
  onSetPriority,
  onUpdateCompletedAt,
  onAddSubtask,
  onRenameSubtask,
  onRequestDeleteTask,
}: {
  tasks: Task[];
  taskView: TaskView;
  now: number;
  use24h: boolean;
  isDesktop?: boolean;
  selectedTaskId: string | null;
  onSelectTaskId: (id: string | null) => void;
  onChangeTaskView: (v: TaskView) => void;
  onCreateTask: (defaults?: Partial<TaskInput>) => void;
  onEditTask: (task: Task) => void;
  onToggleTask: (id: string) => void;
  onSetPriority: (id: string, important: boolean, urgent: boolean) => void;
  onUpdateCompletedAt: (id: string, completedAt: number) => void;
  onAddSubtask: (parentId: string, title: string) => void;
  onRenameSubtask: (id: string, title: string) => void;
  onRequestDeleteTask: (task: Task) => void;
}) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [newSubTitle, setNewSubTitle] = useState<Record<string, string>>({});
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingSubText, setEditingSubText] = useState("");

  const parents = tasks.filter((t) => t.parentId === null);
  const subtasksOf = (parentId: string) => tasks.filter((t) => t.parentId === parentId);

  const filteredParents = parents.filter((t) => {
    if (filter === "all") return true;
    return getTaskStatus(t, now) === filter;
  });

  const selectedTask = parents.find((t) => t.id === selectedTaskId) ?? null;

  const toggleExpand = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));

  /** Badge trạng thái dạng pill có biểu tượng (kiểu v1). */
  const renderStatusBadge = (task: Task) => {
    const status = getTaskStatus(task, now);
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-cal-green-soft px-2 py-1 text-xs font-semibold text-cal-green">
          <CheckCircle2 className="h-3 w-3" />
          Đã xong
        </span>
      );
    }
    if (status === "overdue") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-alert/15 px-2 py-1 text-xs font-semibold text-alert">
          <AlertCircle className="h-3 w-3" />
          Quá hạn
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-panel px-2 py-1 text-xs font-medium text-fg-muted ring-1 ring-inset ring-line">
        <Circle className="h-3 w-3" />
        Chưa xong
      </span>
    );
  };

  /** Tag Quan trọng / Khẩn cấp và màu của Task. */
  const renderTags = (task: Task) => {
    const tone = TONE_STYLES[task.color ?? "blue"];
    return (
      <>
        {task.color && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${tone.bg} ${tone.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
            {tone.label}
          </span>
        )}
        {task.important && (
          <span className="inline-flex items-center gap-1 rounded-full bg-cal-amber-soft px-2 py-1 text-xs font-medium text-cal-amber">
            <Star className="h-3 w-3" />
            Quan trọng
          </span>
        )}
        {task.urgent && (
          <span className="inline-flex items-center gap-1 rounded-full bg-cal-coral-soft px-2 py-1 text-xs font-medium text-cal-coral">
            <Flame className="h-3 w-3" />
            Khẩn cấp
          </span>
        )}
      </>
    );
  };

  const renderDueText = (task: Task) => {
    if (!task.dueDate) return null;
    const dStr = formatDateVi(fromKey(task.dueDate));
    const tStr = task.dueTime !== null ? `${formatTime(task.dueTime, use24h)} · ${dStr}` : dStr;
    const deadline = taskDeadline(task);
    const diff = deadline && !task.done ? deadline.getTime() - now : null;
    return (
      <span className="inline-flex items-center gap-1 text-xs text-fg-subtle tabular-nums">
        {task.dueTime !== null ? <Clock className="h-3 w-3" /> : <CalendarDays className="h-3 w-3" />}
        <span>{tStr}</span>
        {diff !== null && (
          <span className={diff <= 0 ? "font-semibold text-alert" : "text-action"}>
            ({remainingText(diff)})
          </span>
        )}
      </span>
    );
  };

  const renderSubtaskList = (parent: Task) => {
    const subs = subtasksOf(parent.id);
    if (subs.length === 0) return null;
    const isOpen = expanded[parent.id] ?? true;
    const prog = subtaskProgress(subs);

    return (
      <div className="mt-3 border-t border-line/70 pt-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => toggleExpand(parent.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-fg-muted hover:text-fg"
          >
            {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            <span>Công việc con ({subs.length})</span>
          </button>
          {subs.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="h-2 w-20 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full w-full origin-left bg-action transition-transform duration-250 ease-[var(--ease-out)]"
                  style={{ transform: `scaleX(${prog.percent / 100})` }}
                />
              </div>
              <span className="text-xs font-semibold text-fg-muted tabular-nums">
                {prog.done}/{prog.total} ({prog.percent}%)
              </span>
            </div>
          )}
        </div>

        {isOpen && (
          <div className="mt-2 space-y-2 pl-5">
            {subs.map((sub) => (
              <div
                key={sub.id}
                className="group flex items-center justify-between gap-2 rounded-[6px] px-2 py-1 hover:bg-panel"
              >
                {editingSubId === sub.id ? (
                  <input
                    type="text"
                    value={editingSubText}
                    onChange={(e) => setEditingSubText(e.target.value)}
                    onBlur={() => {
                      if (editingSubText.trim()) onRenameSubtask(sub.id, editingSubText);
                      setEditingSubId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (editingSubText.trim()) onRenameSubtask(sub.id, editingSubText);
                        setEditingSubId(null);
                      } else if (e.key === "Escape") {
                        setEditingSubId(null);
                      }
                    }}
                    className="h-7 flex-1 rounded-[6px] border border-action bg-app px-2 text-xs text-fg"
                    autoFocus
                  />
                ) : (
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      sub.done ? "text-fg-subtle line-through" : "text-fg"
                    }`}
                  >
                    {sub.title}
                  </span>
                )}

                <div className="flex shrink-0 items-center gap-1">
                  <div className="flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubId(sub.id);
                        setEditingSubText(sub.title);
                      }}
                      aria-label="Sửa công việc con"
                      className="icon-btn text-fg-subtle hover:text-fg"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteTask(sub)}
                      aria-label="Xóa công việc con"
                      className="icon-btn text-fg-subtle hover:text-alert"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTask(sub.id)}
                    aria-label={sub.done ? "Bỏ hoàn thành công việc con" : "Hoàn thành công việc con"}
                    className="icon-btn text-fg-muted hover:text-action"
                  >
                    {sub.done ? (
                      <CheckCircle2 className="h-4 w-4 text-cal-green" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}

            {/* Thêm Task con nhanh */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = newSubTitle[parent.id] ?? "";
                if (!val.trim()) return;
                onAddSubtask(parent.id, val);
                setNewSubTitle((prev) => ({ ...prev, [parent.id]: "" }));
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={newSubTitle[parent.id] ?? ""}
                onChange={(e) =>
                  setNewSubTitle((prev) => ({ ...prev, [parent.id]: e.target.value }))
                }
                placeholder="+ Thêm công việc con..."
                className="h-7 flex-1 rounded-[6px] border border-line-control bg-app px-2 text-xs text-fg placeholder:text-fg-subtle focus:border-action"
              />
              <button
                type="submit"
                className="h-7 rounded-[6px] border border-line-control bg-panel px-2 text-xs font-medium text-fg hover:bg-line/40"
              >
                Thêm
              </button>
            </form>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-app">
      {/* Toolbar Tasks */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-app px-5 py-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">Quản lý Công việc</h1>
          <p className="text-xs text-fg-subtle">
            {parents.filter((t) => !t.done).length} việc đang mở •{" "}
            {parents.filter((t) => getTaskStatus(t, now) === "overdue").length} quá hạn
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc trạng thái */}
          <div className="inline-flex rounded-[8px] border border-line-control bg-panel p-1">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "incomplete", label: "Chưa xong" },
                { id: "overdue", label: "Quá hạn" },
                { id: "completed", label: "Đã xong" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-7 rounded-[6px] px-3 text-xs font-medium pointer-coarse:h-11 ${
                  filter === f.id ? "bg-app text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* US-07: Chuyển chế độ xem Danh sách / Eisenhower Matrix */}
          <div
            role="tablist"
            aria-label="Chế độ xem công việc"
            className="inline-flex rounded-[8px] border border-line-control bg-panel p-1"
          >
            {TASK_VIEWS.map((v) => {
              const active = taskView === v.id;
              return (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onChangeTaskView(v.id)}
                  className={`inline-flex h-7 items-center gap-2 rounded-[6px] px-3 text-xs font-medium pointer-coarse:h-11 ${
                    active ? "bg-action text-on-action shadow-xs" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  {v.id === "list" ? <List className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onCreateTask()}
            className="inline-flex h-8 items-center gap-2 rounded-[8px] bg-action px-3 text-xs font-semibold pointer-coarse:h-11 text-on-action hover:bg-action-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm công việc
          </button>
        </div>
      </div>

      {/* Nội dung Split View */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5">
          {taskView === "list" ? (
            <div className="mx-auto max-w-3xl space-y-3">
              {filteredParents.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-line bg-panel p-8 text-center text-sm text-fg-subtle">
                  Không có công việc phù hợp với bộ lọc.
                </div>
              ) : (
                filteredParents.map((task) => {
                  const tone = TONE_STYLES[task.color ?? "blue"];
                  const isSelected = selectedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className={`rounded-[8px] border bg-app p-4 transition-colors ${
                        isSelected ? "border-action bg-panel ring-1 ring-action/30" : "border-line hover:border-line-strong"
                      } ${tone.bar}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectTaskId(task.id)}
                              className={`text-left text-base font-semibold ${
                                task.done ? "text-fg-subtle line-through" : "text-fg"
                              }`}
                            >
                              {task.title}
                            </button>
                            <div className="flex items-center gap-2">
                              {renderStatusBadge(task)}
                              <button
                                type="button"
                                onClick={() => onSetPriority(task.id, !task.important, task.urgent)}
                                title={task.important ? "Bỏ đánh dấu Quan trọng" : "Đánh dấu Quan trọng"}
                                aria-label={task.important ? "Bỏ đánh dấu Quan trọng" : "Đánh dấu Quan trọng"}
                                aria-pressed={task.important}
                                className={`icon-btn ${
                                  task.important
                                    ? "bg-cal-amber-soft text-cal-amber"
                                    : "text-fg-subtle hover:bg-panel"
                                }`}
                              >
                                <Star className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onSetPriority(task.id, task.important, !task.urgent)}
                                title={task.urgent ? "Bỏ đánh dấu Khẩn cấp" : "Đánh dấu Khẩn cấp"}
                                aria-label={task.urgent ? "Bỏ đánh dấu Khẩn cấp" : "Đánh dấu Khẩn cấp"}
                                aria-pressed={task.urgent}
                                className={`icon-btn ${
                                  task.urgent
                                    ? "bg-cal-coral-soft text-cal-coral"
                                    : "text-fg-subtle hover:bg-panel"
                                }`}
                              >
                                <Flame className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                aria-label="Sửa công việc"
                                className="icon-btn text-fg-subtle hover:bg-panel hover:text-fg"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestDeleteTask(task)}
                                aria-label="Xóa công việc"
                                className="icon-btn text-fg-subtle hover:bg-panel hover:text-alert"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-1">{renderDueText(task)}</div>
                          {task.note && (
                            <p className="mt-1 text-xs text-fg-muted">{task.note}</p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {renderTags(task)}
                          </div>

                          {renderSubtaskList(task)}
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={task.done ? "Bỏ hoàn thành" : "Hoàn thành"}
                          className="mt-1 shrink-0 text-fg-muted hover:text-action"
                        >
                          {task.done ? (
                            <CheckCircle2 className="h-5 w-5 text-cal-green" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* US-07: Ma trận Eisenhower 4 nhóm */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {QUADRANTS.map((q) => {
                const items = filteredParents.filter((t) => getTaskQuadrant(t) === q.id);
                return (
                  <div
                    key={q.id}
                    className={`flex min-h-64 flex-col rounded-[8px] border border-line p-4 ${q.areaClass}`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div>
                        <span className={`inline-block rounded-[6px] px-2 py-1 text-xs font-semibold ${q.badgeClass}`}>
                          {q.subtitle}
                        </span>
                        <h2 className="mt-1 font-display text-lg font-bold text-fg">{q.title}</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCreateTask({ important: q.important, urgent: q.urgent })}
                        className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-line-control bg-app px-2 text-xs font-medium text-fg hover:bg-panel"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm
                      </button>
                    </div>

                    <div className="flex-1 space-y-2">
                      {items.length === 0 ? (
                        <p className="rounded-[8px] border border-dashed border-line/80 bg-app/50 p-3 text-xs text-fg-subtle">
                          Không có công việc trong nhóm này.
                        </p>
                      ) : (
                        items.map((task) => {
                          const subs = subtasksOf(task.id);
                          const prog = subtaskProgress(subs);
                          return (
                            <div
                              key={task.id}
                              className="rounded-[8px] border border-line bg-app p-3 shadow-xs"
                            >
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleTask(task.id)}
                                  aria-label={task.done ? `Bỏ hoàn thành ${task.title}` : `Hoàn thành ${task.title}`}
                                  aria-pressed={task.done}
                                  className="mt-1 text-fg-muted hover:text-action"
                                >
                                  {task.done ? (
                                    <CheckCircle2 className="h-4 w-4 text-cal-green" />
                                  ) : (
                                    <Circle className="h-4 w-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSelectTaskId(task.id)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div
                                    className={`text-sm font-semibold ${
                                      task.done ? "text-fg-subtle line-through" : "text-fg"
                                    }`}
                                  >
                                    {task.title}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-2">
                                    {renderDueText(task)}
                                    {subs.length > 0 && (
                                      <span className="text-xs font-medium text-fg-muted tabular-nums">
                                        Công việc con: {prog.done}/{prog.total} ({prog.percent}%)
                                      </span>
                                    )}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditTask(task)}
                                  aria-label="Sửa"
                                  className="icon-btn text-fg-subtle hover:text-fg"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chi tiết công việc bên phải (desktop) hoặc drawer (mobile/tablet) */}
        {selectedTask &&
          (() => {
            const detailContent = (
              <>
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                    Chi tiết công việc
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTaskId(null)}
                    aria-label="Đóng chi tiết"
                    className="icon-btn text-fg-muted hover:bg-line/40 hover:text-fg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {renderStatusBadge(selectedTask)}
                      {renderTags(selectedTask)}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-fg">
                      {selectedTask.title}
                    </h3>
                    {selectedTask.note && (
                      <p className="mt-2 text-sm text-fg-muted">{selectedTask.note}</p>
                    )}
                  </div>

                  <div className="space-y-2 rounded-[8px] border border-line bg-app p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-fg-subtle">Hạn hoàn thành</span>
                      <span className="font-medium text-fg tabular-nums">
                        {selectedTask.dueDate
                          ? `${formatDateVi(fromKey(selectedTask.dueDate))}${
                              selectedTask.dueTime !== null
                                ? ` ${formatTime(selectedTask.dueTime, use24h)}`
                                : " (Cả ngày)"
                            }`
                          : "Không có"}
                      </span>
                    </div>
                    {selectedTask.done && selectedTask.completedAt && (
                      <div className="border-t border-line pt-2">
                        <label className="mb-1 block text-fg-subtle">
                          Hoàn thành thực tế (có thể chỉnh sửa)
                        </label>
                        <input
                          type="datetime-local"
                          value={new Date(
                            selectedTask.completedAt -
                              new Date(selectedTask.completedAt).getTimezoneOffset() * 60000,
                          )
                            .toISOString()
                            .slice(0, 16)}
                          onChange={(e) => {
                            const ms = new Date(e.target.value).getTime();
                            if (!Number.isNaN(ms)) onUpdateCompletedAt(selectedTask.id, ms);
                          }}
                          className="h-8 w-full rounded-[6px] border border-line-control bg-panel px-2 text-xs text-fg tabular-nums"
                        />
                      </div>
                    )}
                  </div>

                  <div>{renderSubtaskList(selectedTask)}</div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onEditTask(selectedTask)}
                      className="flex-1 rounded-[8px] border border-line-control bg-app py-2 text-xs font-semibold text-fg hover:bg-line/40"
                    >
                      Chỉnh sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteTask(selectedTask)}
                      className="rounded-[8px] border border-alert/30 bg-alert/10 px-3 py-2 text-xs font-semibold text-alert hover:bg-alert/20"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </>
            );

            return isDesktop ? (
              <aside className="flex w-80 shrink-0 flex-col border-l border-line bg-panel">
                {detailContent}
              </aside>
            ) : (
              <TaskDetailDrawer
                title={selectedTask.title}
                onClose={() => onSelectTaskId(null)}
              >
                {detailContent}
              </TaskDetailDrawer>
            );
          })()}
      </div>
    </div>
  );
}

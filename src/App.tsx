import { addDays, addMonths, formatDateVi, formatMonthYear, formatRange, fromKey, isoWeekNumber, startOfDay, toKey, weekDays, weekdayFull } from "./lib/date";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDialog } from "./components/CalendarDialog";
import { EventFormDialog, type EventDialogState } from "./components/calendar/EventFormDialog";
import { CalendarGrid } from "./components/calendar/CalendarGrid";
import { CalendarToolbar } from "./components/calendar/CalendarToolbar";
import { DetailPanel, DetailPanelDrawer, ItemDetailDrawer, type CalendarSelectedItem } from "./components/calendar/DetailPanel";
import { MobileFloatingNav } from "./components/MobileFloatingNav";
import { SettingsWorkspace } from "./components/settings/SettingsWorkspace";
import { Sidebar } from "./components/Sidebar";
import { TaskFormDialog, type TaskDialogState } from "./components/tasks/TaskFormDialog";
import { TasksWorkspace } from "./components/tasks/TasksWorkspace";
import { ConfirmDialog, Modal, ScopeDialog, Toast, type ToastState } from "./components/ui/Modal";
import { TopHeader, type AppSection } from "./components/TopHeader";
import { useActivityStore } from "./lib/activityStore";
import { lockSession } from "./lib/session";
import { exportSnapshot, importSnapshot, parseSnapshot } from "./data/backup";
import { useRepository } from "./data/RepositoryProvider";
import { type CalEvent, type CalendarGroup } from "./lib/calendars";
import { buildCountdown, buildReminderItems, countdownEvents, reminderEvents, type CountdownItem } from "./lib/countdown";
import { activityFinish } from "./domain/activityFinish";
import { expandRecurringEvents } from "./lib/rrule";
import { planMove, type SeriesInput, type SeriesScope } from "./domain/seriesEdit";
import { useSettingsStore, type DefaultView } from "./lib/settingsStore";
import { useCalendarStore } from "./lib/store";
import { useTaskStore } from "./lib/taskStore";
import { useGoogleIntegration } from "./lib/useGoogleIntegration";
import type { StoreError } from "./lib/sync";
import { type Task, type TaskInput, type TaskView } from "./lib/tasks";
import { applyTheme, nextThemeMode, type ThemeMode } from "./lib/theme";
import { useMedia } from "./lib/useMedia";
import { useNow } from "./lib/useNow";
import { isAwayFromToday } from "./lib/mobileCalendar";
import { useSwipe } from "./lib/useSwipe";
import { arrowTarget, isArrowKeyTaken } from "./lib/keyboardNav";
import { CountdownWorkspace } from "./components/countdown/CountdownWorkspace";
import { ActivityWorkspace } from "./components/activity/ActivityWorkspace";
import { TrashWorkspace } from "./components/trash/TrashWorkspace";

const SECTION_KEY = "lichviet.section";
const TASK_VIEW_KEY = "lichviet.taskview";
const DRAWER_KEY = "lichviet.drawer";

type DeleteTarget =
  | { kind: "task"; task: Task }
  | { kind: "event"; event: CalEvent; scope?: SeriesScope; occurrenceDate?: string; askScope?: boolean }
  | { kind: "calendar"; calendar: CalendarGroup };

/** Câu xác nhận phải nói đúng việc sắp làm theo phạm vi đã chọn trong biểu mẫu. */
function deleteEventMessage({ event, scope, occurrenceDate }: Extract<DeleteTarget, { kind: "event" }>): string {
  if (occurrenceDate && scope === "this") return `Chỉ lần ngày ${formatDateVi(fromKey(occurrenceDate))} của “${event.title}” bị xóa.`;
  if (occurrenceDate && scope === "following" && occurrenceDate > event.date) {
    return `“${event.title}” từ ngày ${formatDateVi(fromKey(occurrenceDate))} trở đi bị xóa.`;
  }
  return `“${event.title}” sẽ được chuyển vào Thùng rác.`;
}

function readSection(): AppSection {
  const saved = localStorage.getItem(SECTION_KEY);
  return saved === "tasks" || saved === "countdown" || saved === "activity" || saved === "trash" || saved === "settings"
    ? saved
    : "calendar";
}

export default function App() {
  // Cài đặt được tải trước để các giá trị như chế độ xem mặc định đúng ngay từ đầu.
  const settingsStore = useSettingsStore();
  if (!settingsStore.ready) {
    return (
      <div className="flex h-dvh items-center justify-center bg-app text-sm text-fg-muted">
        Đang tải dữ liệu...
      </div>
    );
  }
  return <Workspace settingsStore={settingsStore} />;
}

/** Hiện thông báo mỗi khi store báo lỗi mới. */
function useErrorToast(error: StoreError | null, show: (message: string) => void) {
  useEffect(() => {
    if (error) show(error.message);
  }, [error]);
}

function Workspace({ settingsStore }: { settingsStore: ReturnType<typeof useSettingsStore> }) {
  const repository = useRepository();
  const calendarStore = useCalendarStore();
  const taskStore = useTaskStore();
  const activityStore = useActivityStore();
  const { settings, updateSettings } = settingsStore;
  const isDesktop = useMedia("(min-width: 1024px)");
  const isWideCalendar = useMedia("(min-width: 1280px)");
  const now = useNow(1000);
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const [cursor, setCursor] = useState(today);
  const [section, setSection] = useState<AppSection>(readSection);
  // Mỗi lần mở app bắt đầu bằng chế độ xem mặc định trong Cài đặt (FR-DSP-008).
  const [view, setView] = useState<DefaultView>(settings.defaultView);
  const [calendarDetailsOpen, setCalendarDetailsOpen] = useState(false);
  const [selectedCalendarItem, setSelectedCalendarItem] = useState<CalendarSelectedItem | null>(null);
  const [overlayDetailItem, setOverlayDetailItem] = useState<CalendarSelectedItem | null>(null);
  const [taskView, setTaskView] = useState<TaskView>(() => {
    const saved = localStorage.getItem(TASK_VIEW_KEY);
    return saved === "matrix" ? "matrix" : "list";
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(settings.theme);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem(DRAWER_KEY);
    if (saved === "open") return window.innerWidth >= 1024;
    if (saved === "closed") return false;
    return window.innerWidth >= 1024;
  });
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null);
  const [eventDialog, setEventDialog] = useState<EventDialogState | null>(null);
  const [calendarDialog, setCalendarDialog] = useState<{ initial?: CalendarGroup } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);
  const [pendingMove, setPendingMove] = useState<{ input: SeriesInput; occurrenceDate: string } | null>(null);
  const [resumeActivitiesOpen, setResumeActivitiesOpen] = useState(false);
  const resumePromptShown = useRef(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const google = useGoogleIntegration({
    repository,
    settings,
    updateSettings,
    unlinkAccount: settingsStore.unlinkAccount,
    reloadCalendar: calendarStore.loadAll,
    reloadTasks: taskStore.loadAll,
    reloadActivity: activityStore.loadAll,
    reloadSettings: settingsStore.loadAll,
    removeAccountCalendars: calendarStore.removeAccountCalendars,
    removeAccountTasks: taskStore.removeAccountTasks,
    announce,
  });
  useErrorToast(calendarStore.error, (message) => announce(message));
  useErrorToast(taskStore.error, (message) => announce(message));
  useErrorToast(activityStore.error, (message) => announce(message));
  useErrorToast(settingsStore.error, (message) => announce(message));

  useEffect(() => {
    applyTheme(themeMode);
    if (themeMode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyTheme("system");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [themeMode]);
  useEffect(() => {
    if (settings.theme !== themeMode) setThemeMode(settings.theme);
  }, [settings.theme]);
  useEffect(() => { localStorage.setItem(SECTION_KEY, section); }, [section]);
  useEffect(() => {
    // Chỉ ghi nhớ lựa chọn mở/đóng của người dùng trên màn hình rộng.
    if (window.innerWidth >= 1024) localStorage.setItem(DRAWER_KEY, sidebarOpen ? "open" : "closed");
  }, [sidebarOpen]);
  useEffect(() => { localStorage.setItem(TASK_VIEW_KEY, taskView); }, [taskView]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday((current) => {
        const next = startOfDay(new Date());
        return current.getTime() === next.getTime() ? current : next;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleEvents = useMemo(
    () => calendarStore.events.filter((event) => !calendarStore.hidden.includes(event.calendarId)),
    [calendarStore.events, calendarStore.hidden],
  );
  const recurrenceRange = useMemo(() => {
    if (view === "year") return { from: `${cursor.getFullYear()}-01-01`, to: `${cursor.getFullYear()}-12-31` };
    if (view === "month") {
      const from = new Date(cursor.getFullYear(), cursor.getMonth(), 1 - 7);
      const to = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 7);
      return { from: toKey(from), to: toKey(to) };
    }
    if (view === "schedule") return { from: toKey(cursor), to: toKey(addDays(cursor, 20)) };
    const rangeDays = view === "day" ? [cursor] : weekDays(cursor, settings.weekStart, settings.showWeekend);
    return { from: toKey(rangeDays[0] ?? cursor), to: toKey(rangeDays[rangeDays.length - 1] ?? cursor) };
  }, [cursor, settings.showWeekend, settings.weekStart, view]);
  const expandedEvents = useMemo(
    () => expandRecurringEvents(visibleEvents, recurrenceRange.from, recurrenceRange.to),
    [recurrenceRange.from, recurrenceRange.to, visibleEvents],
  );
  const searchQuery = search.trim().toLocaleLowerCase("vi");
  const matchesSearch = (title: string, note = "") =>
    !searchQuery || `${title} ${note}`.toLocaleLowerCase("vi").includes(searchQuery);
  const searchedEvents = useMemo(() => {
    return expandedEvents.filter((event) => matchesSearch(event.title, event.note));
  }, [expandedEvents, searchQuery]);
  const searchedTasks = useMemo(
    () => taskStore.tasks.filter((task) => matchesSearch(task.title, task.note)),
    [searchQuery, taskStore.tasks],
  );
  const searchedActivities = useMemo(
    () => activityStore.activities.filter((activity) => matchesSearch(activity.title, activity.note)),
    [activityStore.activities, searchQuery],
  );
  // Đếm ngược và chuông không phụ thuộc khoảng lịch đang xem. Khai triển chuỗi lặp theo phút,
  // không theo từng giây (giờ bắt đầu sự kiện luôn tròn phút).
  const minute = Math.floor(now / 60_000) * 60_000;
  const matchingEvents = useMemo(
    () => visibleEvents.filter((event) => matchesSearch(event.title, event.note)),
    [visibleEvents, searchQuery],
  );
  const countdownSource = useMemo(() => countdownEvents(matchingEvents, minute), [matchingEvents, minute]);
  const reminderSource = useMemo(() => reminderEvents(matchingEvents, minute), [matchingEvents, minute]);
  const countdownItems = useMemo(
    () => buildCountdown(searchedTasks, countdownSource, now),
    [countdownSource, now, searchedTasks],
  );
  const nextItem = useMemo<CountdownItem | null>(
    () => countdownItems.find((item) => item.target.getTime() > now) ?? null,
    [countdownItems, now],
  );
  const reminderItems = useMemo(
    () => buildReminderItems(searchedTasks, reminderSource, now),
    [now, reminderSource, searchedTasks],
  );
  const activeActivities = activityStore.activities.filter((item) => item.status === "in_progress").length;
  useEffect(() => {
    // Chỉ hỏi về hoạt động còn dở từ trước khi mở app, không hỏi khi vừa bấm bắt đầu (FR-ACT-008).
    if (!activityStore.ready || resumePromptShown.current) return;
    resumePromptShown.current = true;
    if (activeActivities > 0) setResumeActivitiesOpen(true);
  }, [activityStore.ready, activeActivities]);
  const trashCount = calendarStore.trashEvents.length + taskStore.trashTasks.length + activityStore.trashActivities.length;
  const days = view === "day" ? [cursor] : weekDays(cursor, settings.weekStart, settings.showWeekend);
  const title = view === "month"
    ? formatMonthYear(cursor)
    : view === "year"
      ? `Năm ${cursor.getFullYear()}`
      : view === "schedule"
        ? `Từ ${formatDateVi(cursor)}`
        : view === "day"
          ? `${weekdayFull(cursor)}, ${formatDateVi(cursor)}`
          : formatRange(days[0] ?? cursor, days[days.length - 1] ?? cursor);
  const subtitle = view === "year" ? "" : `Tuần ${isoWeekNumber(cursor)}`;

  function announce(message: string, onUndo?: () => void) {
    setToast({ id: Date.now(), message, onUndo });
  }

  async function handleExport() {
    try {
      const snapshot = await exportSnapshot(repository);
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `lichviet-backup-${new Date(snapshot.exportedAt).toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      announce("Đã xuất bản sao dữ liệu. PIN không nằm trong tệp.");
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Không xuất được dữ liệu.");
    }
  }

  async function handleImportFile(file: File) {
    const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_IMPORT_BYTES) {
      announce("Tệp JSON vượt giới hạn 5 MB.");
      return;
    }
    try {
      const result = await importSnapshot(repository, parseSnapshot(await file.text()));
      await Promise.all([calendarStore.loadAll(), taskStore.loadAll(), activityStore.loadAll(), settingsStore.loadAll()]);
      announce(`Đã nhập ${result.calendars + result.events + result.tasks + result.activities} bản ghi.`);
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Không nhập được dữ liệu.");
    }
  }
  function openCreateEvent(dateKey = toKey(cursor), startMinutes?: number) {
    setEventDialog({ mode: "create", dateKey, startMinutes });
  }
  function openCountdownItem(item: CountdownItem) {
    if (item.kind === "task") {
      const task = taskStore.tasks.find((entry) => entry.id === item.id);
      if (!task) return;
      const targetId = task.parentId ?? task.id;
      if (section === "tasks") setSelectedTaskId(targetId);
      else if (section === "calendar") openTaskDetailInCalendar(task);
      else setOverlayDetailItem({ kind: "task", taskId: targetId });
    } else {
      const event = findListedEvent(item.id);
      if (!event) return;
      if (section === "calendar") openEventDetail(event);
      else setOverlayDetailItem({ kind: "event", event });
    }
  }
  /** Mục trong Đếm ngược/chuông có thể là một lần của chuỗi, id dạng `chuỗi@ngày`. */
  function findListedEvent(id: string): CalEvent | undefined {
    return [countdownSource, reminderSource, calendarStore.events]
      .map((list) => list.find((entry) => entry.id === id))
      .find(Boolean);
  }
  function canonicalEvent(event: CalEvent): CalEvent {
    return event.occurrenceOf
      ? calendarStore.events.find((entry) => entry.id === event.occurrenceOf) ?? event
      : event;
  }
  function openEventDetail(event: CalEvent) {
    setCursor(fromKey(event.date));
    setSelectedCalendarItem({ kind: "event", event });
    setCalendarDetailsOpen(true);
  }
  function openTaskDetailInCalendar(task: Task) {
    const targetId = task.parentId ?? task.id;
    if (task.dueDate) setCursor(fromKey(task.dueDate));
    setSelectedCalendarItem({ kind: "task", taskId: targetId });
    setCalendarDetailsOpen(true);
  }
  function openEditEvent(event: CalEvent) {
    setEventDialog({ mode: "edit", event: canonicalEvent(event), occurrenceDate: event.date });
  }
  function requestDeleteEvent(event: CalEvent) {
    const base = canonicalEvent(event);
    const rule = base.recurrence;
    const repeats = Boolean(rule && (rule.freq !== "none" || rule.rdates?.length));
    setPendingDelete({ kind: "event", event: base, occurrenceDate: event.date, askScope: repeats });
  }
  function openTask(task: Task) {
    if (task.parentId) {
      const parent = taskStore.tasks.find((item) => item.id === task.parentId);
      if (parent) setTaskDialog({ mode: "edit", task: parent });
      return;
    }
    setTaskDialog({ mode: "edit", task });
  }
  function handleTaskDelete(task: Task) {
    setPendingDelete({ kind: "task", task });
    setTaskDialog(null);
  }
  function handleDeleteConfirm(pickedScope?: SeriesScope) {
    const target = pendingDelete;
    if (!target) return;
    setPendingDelete(null);
    if (target.kind === "task") {
      taskStore.remove(target.task.id);
      if (selectedCalendarItem?.kind === "task" && selectedCalendarItem.taskId === target.task.id) {
        setSelectedCalendarItem(null);
      }
      if (overlayDetailItem?.kind === "task" && overlayDetailItem.taskId === target.task.id) {
        setOverlayDetailItem(null);
      }
      if (selectedTaskId === target.task.id) {
        setSelectedTaskId(null);
      }
      announce(`Đã chuyển công việc “${target.task.title}” vào Thùng rác.`, () =>
        taskStore.restoreTask(target.task),
      );
    } else if (target.kind === "event") {
      const scope = pickedScope ?? target.scope;
      let outcome: "trimmed" | "trashed" = "trashed";
      if (scope && scope !== "all") {
        outcome = calendarStore.removeRecurring(target.event.id, scope, target.occurrenceDate);
      } else {
        calendarStore.remove(target.event.id);
      }
      if (
        selectedCalendarItem?.kind === "event" &&
        (selectedCalendarItem.event.id === target.event.id ||
          selectedCalendarItem.event.occurrenceOf === target.event.id)
      ) {
        setSelectedCalendarItem(null);
      }
      if (
        overlayDetailItem?.kind === "event" &&
        (overlayDetailItem.event.id === target.event.id ||
          overlayDetailItem.event.occurrenceOf === target.event.id)
      ) {
        setOverlayDetailItem(null);
      }
      if (outcome === "trimmed") {
        announce(`Đã xóa ${scope === "this" ? "một lần" : "các lần sau"} của “${target.event.title}”.`, () =>
          calendarStore.restoreRecurrence(target.event),
        );
      } else {
        announce(`Đã chuyển sự kiện “${target.event.title}” vào Thùng rác.`, () =>
          calendarStore.restore(target.event),
        );
      }
    } else {
      calendarStore.removeCalendar(target.calendar.id);
      announce(`Đã xóa lịch “${target.calendar.name}”.`);
    }
  }
  function moveEvent(id: string, dateKey: string, startMinutes?: number) {
    // `expandedEvents` chứa đúng các ô đang kéo được, kể cả từng lần của chuỗi lặp.
    const occurrence = expandedEvents.find((item) => item.id === id);
    if (!occurrence) return;
    const series = canonicalEvent(occurrence);
    const moved = planMove({ ...occurrence, recurrence: series.recurrence }, dateKey, startMinutes);
    if (!moved) return;
    const input = { ...moved, id: series.id };
    if (series.recurrence) {
      setPendingMove({ input, occurrenceDate: occurrence.date });
      return;
    }
    calendarStore.save(input);
    announce(`Đã chuyển “${series.title}”.`);
  }
  function confirmMove(scope: SeriesScope) {
    if (!pendingMove) return;
    calendarStore.saveRecurring(pendingMove.input, scope, pendingMove.occurrenceDate);
    announce(`Đã chuyển “${pendingMove.input.title}”.`);
    setPendingMove(null);
    setSelectedCalendarItem(null);
  }
  function shiftCursor(direction: -1 | 1) {
    setCursor((current) => {
      if (view === "day") return addDays(current, direction);
      if (view === "week") return addDays(current, direction * 7);
      if (view === "month") return addMonths(current, direction);
      if (view === "year") return new Date(current.getFullYear() + direction, current.getMonth(), 1);
      return addDays(current, direction * 21);
    });
  }

  // Chỉ chế độ Ngày/Tuần khi ẩn cuối tuần mới bỏ qua T7, CN (Ngày vẫn hiện mọi ngày).
  const skipWeekend = view === "week" && !settings.showWeekend;
  useEffect(() => {
    if (section !== "calendar") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isArrowKeyTaken(event)) return;
      const next = arrowTarget(event.key, cursor, skipWeekend);
      if (!next) return;
      event.preventDefault();
      setCursor(next);
      setSelectedCalendarItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cursor, section, skipWeekend]);

  const loading = !(calendarStore.ready && taskStore.ready && activityStore.ready);
  // Điện thoại và máy tính bảng: lịch phẳng, cả trang cuộn một lần.
  const flatCalendar = !isDesktop && section === "calendar";
  const swipeRef = useSwipe(shiftCursor);
  useEffect(() => {
    document.documentElement.classList.toggle("page-scroll", flatCalendar);
    return () => document.documentElement.classList.remove("page-scroll");
  }, [flatCalendar]);

  const sectionContent = () => {
    if (loading) {
      return (
        <main id="main" className="flex min-h-0 flex-1 items-center justify-center text-sm text-fg-muted">
          Đang tải dữ liệu...
        </main>
      );
    }
    if (section === "calendar") {
      const detailPanelProps = {
        date: cursor,
        events: searchedEvents,
        tasks: searchedTasks,
        calendars: calendarStore.calendars,
        use24h: settings.use24h,
        now,
        selectedItem: selectedCalendarItem,
        onStepDay: (direction: -1 | 1) => {
          const next = arrowTarget(direction < 0 ? "ArrowLeft" : "ArrowRight", cursor, skipWeekend);
          if (next) setCursor(next);
        },
        onClearSelectedItem: () => setSelectedCalendarItem(null),
        onSelectEvent: openEventDetail,
        onSelectTask: openTaskDetailInCalendar,
        onEditEvent: openEditEvent,
        onDeleteEvent: requestDeleteEvent,
        onEditTask: openTask,
        onDeleteTask: handleTaskDelete,
        onToggleTask: taskStore.toggle,
        onCreateEventOnDate: openCreateEvent,
        onClose: () => {
          setCalendarDetailsOpen(false);
          setSelectedCalendarItem(null);
        },
      };

      return (
        <>
          {!flatCalendar && <CalendarToolbar
            title={title}
            subtitle={subtitle}
            view={view}
            onViewChange={setView}
            onPrev={() => shiftCursor(-1)}
            onNext={() => shiftCursor(1)}
            onToday={() => setCursor(today)}
            showDetails={calendarDetailsOpen}
            onToggleDetails={() => setCalendarDetailsOpen((open) => !open)}
            onCreateEvent={() => openCreateEvent()}
          />}
          <main id="main" className={flatCalendar ? "flex min-w-0 flex-1 touch-pan-y flex-col overflow-x-clip pb-44" : "flex min-h-0 flex-1"}>
            <div ref={flatCalendar ? swipeRef : undefined} className={flatCalendar ? "flex min-h-[60dvh] min-w-0 flex-col" : "contents"}>
            <CalendarGrid
              flat={flatCalendar}
              view={view}
              cursor={cursor}
              today={today}
              events={searchedEvents}
              tasks={searchedTasks}
              calendars={calendarStore.calendars}
              weekStart={settings.weekStart}
              showWeekend={settings.showWeekend}
              use24h={settings.use24h}
              showTaskLayer={settings.showTaskLayer}
              onSelectDate={(day) => {
                setCursor(day);
                setSelectedCalendarItem(null);
              }}
              onJumpToDay={(day) => { setCursor(day); setView("day"); }}
              onSelectEvent={openEventDetail}
              onSelectTask={openTaskDetailInCalendar}
              onCreateAt={openCreateEvent}
              onMoveEvent={moveEvent}
            />
            </div>
            {calendarDetailsOpen &&
              (isWideCalendar ? (
                <DetailPanel {...detailPanelProps} />
              ) : (
                <DetailPanelDrawer {...detailPanelProps} />
              ))}
          </main>
        </>
      );
    }
    if (section === "tasks") {
      return (
        <TasksWorkspace
          tasks={searchedTasks}
          taskView={taskView}
          now={now}
          use24h={settings.use24h}
          isDesktop={isDesktop}
          selectedTaskId={selectedTaskId}
          onSelectTaskId={setSelectedTaskId}
          onChangeTaskView={setTaskView}
          onCreateTask={(defaults) => setTaskDialog({ mode: "create", defaults })}
          onEditTask={openTask}
          onToggleTask={taskStore.toggle}
          onSetPriority={taskStore.setPriority}
          onUpdateCompletedAt={taskStore.updateCompletedAt}
          onAddSubtask={taskStore.addSubtask}
          onRenameSubtask={taskStore.renameSubtask}
          onRequestDeleteTask={handleTaskDelete}
        />
      );
    }
    if (section === "countdown") {
      return (
        <CountdownWorkspace
          items={countdownItems}
          highlightKey={nextItem?.key ?? null}
          now={now}
          onOpenTask={(id) => {
            const task = taskStore.tasks.find((item) => item.id === id);
            if (task) setOverlayDetailItem({ kind: "task", taskId: task.parentId ?? task.id });
          }}
          onOpenEvent={(id) => {
            const event = findListedEvent(id);
            if (event) setOverlayDetailItem({ kind: "event", event });
          }}
        />
      );
    }
    if (section === "activity") {
      return <ActivityWorkspace activities={searchedActivities} onSave={activityStore.saveActivity} onCancel={activityStore.cancelActivity} onDelete={activityStore.removeActivity} />;
    }
    if (section === "trash") {
      return (
        <TrashWorkspace
          events={calendarStore.trashEvents}
          tasks={taskStore.trashTasks}
          activities={activityStore.trashActivities}
          onRestoreEvent={calendarStore.restore}
          onRestoreTask={taskStore.restoreTask}
          onRestoreActivity={(id) => {
            const activity = activityStore.trashActivities.find((item) => item.id === id);
            if (activity) activityStore.restoreActivity(activity);
          }}
          onDeleteEvent={calendarStore.permanentDeleteEvent}
          onDeleteTask={taskStore.permanentDeleteTask}
          onDeleteActivity={activityStore.permanentDeleteActivity}
          onEmptyTrash={() => {
            for (const ev of calendarStore.trashEvents) calendarStore.permanentDeleteEvent(ev.id);
            for (const t of taskStore.trashTasks.filter((x) => x.parentId === null)) taskStore.permanentDeleteTask(t.id);
            for (const a of activityStore.trashActivities) activityStore.permanentDeleteActivity(a.id);
            announce("Đã xóa sạch thùng rác.");
          }}
        />
      );
    }
    return (
      <SettingsWorkspace
        settings={settings}
        onUpdate={updateSettings}
        themeMode={themeMode}
        onSetTheme={(mode) => {
          setThemeMode(mode);
          updateSettings({ theme: mode });
        }}
        calendars={calendarStore.calendars}
        onAddCalendar={() => setCalendarDialog({})}
        onEditCalendar={(calendar) => setCalendarDialog({ initial: calendar })}
        onToggleCalendar={calendarStore.toggleCalendar}
        onExport={() => void handleExport()}
        onImportFile={(file) => void handleImportFile(file)}
        googleConfigured={google.configured}
        googleBusy={google.busy}
        googleError={google.error}
        onGoogleConnect={google.connect}
        onGoogleSync={google.sync}
        onGoogleDisconnect={google.disconnect}
        driveBusy={google.driveBusy}
        driveStatus={google.driveStatus}
        driveError={google.driveError}
        driveLastSyncAt={google.driveLastSyncAt}
        onDriveSync={google.driveSync}
        onLogout={() => lockSession()}
      />
    );
  };

  return (
    <div className={`flex min-w-0 bg-app text-fg ${flatCalendar ? "min-h-dvh" : "h-dvh"}`}>
      {isDesktop && (
        <Sidebar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((open) => !open)}
          onClose={() => setSidebarOpen(false)}
          closeOnSelect={false}
          section={section}
          onSelectSection={setSection}
          cursor={cursor}
          today={today}
          weekStart={settings.weekStart}
          onPickDate={setCursor}
          calendars={calendarStore.calendars}
          onToggleCalendar={calendarStore.toggleCalendar}
          taskCount={taskStore.tasks.filter((task) => task.parentId === null && !task.done).length}
          countdownCount={countdownItems.length}
          inProgressActivities={activeActivities}
        />
      )}
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col lg:pb-0 ${flatCalendar ? "" : "pb-[calc(4rem+env(safe-area-inset-bottom))]"}`}>
        <TopHeader
          search={search}
          onSearchChange={setSearch}
          themeMode={themeMode}
          onCycleTheme={() => {
            const next = nextThemeMode(themeMode);
            setThemeMode(next);
            updateSettings({ theme: next });
          }}
          drawerOpen={sidebarOpen}
          onToggleDrawer={() => setSidebarOpen((open) => !open)}
          section={section}
          onSelectSection={setSection}
          trashCount={trashCount}
          nextItem={nextItem}
          reminders={reminderItems}
          now={now}
          onOpenItem={openCountdownItem}
          calendarHeader={flatCalendar ? {
            title,
            subtitle,
            view,
            onViewChange: setView,
            showDetails: calendarDetailsOpen,
            onToggleDetails: () => setCalendarDetailsOpen((open) => !open),
          } : undefined}
        />
        {sectionContent()}
      </div>

      {overlayDetailItem && (
        <ItemDetailDrawer
          item={overlayDetailItem}
          tasks={searchedTasks}
          calendars={calendarStore.calendars}
          use24h={settings.use24h}
          now={now}
          onEditEvent={openEditEvent}
          onDeleteEvent={requestDeleteEvent}
          onEditTask={openTask}
          onDeleteTask={handleTaskDelete}
          onToggleTask={taskStore.toggle}
          onClose={() => setOverlayDetailItem(null)}
        />
      )}
      {taskDialog && (
        <TaskFormDialog
          key={taskDialog.mode === "edit" ? taskDialog.task.id : "new-task"}
          state={taskDialog}
          accounts={settings.linkedAccounts}
          onSave={(input: TaskInput) => {
            const id = taskStore.save(input);
            announce(input.id ? "Đã cập nhật công việc." : "Đã tạo công việc.");
            const parent = taskStore.tasks.find((task) => task.id === id);
            if (parent) setTaskDialog({ mode: "edit", task: parent });
            setTaskDialog(null);
          }}
          onRequestDelete={handleTaskDelete}
          onClose={() => setTaskDialog(null)}
        />
      )}
      {eventDialog && (
        <EventFormDialog
          key={eventDialog.mode === "edit" ? eventDialog.event.id : `new-${eventDialog.dateKey}`}
          state={eventDialog}
          calendars={calendarStore.calendars}
          defaultReminderMin={settings.defaultEventReminderMin}
          defaultAllDayReminderTime={settings.defaultAllDayReminderTime}
          onSave={(event, scope) => {
            const editingSeries = eventDialog.mode === "edit" && Boolean(eventDialog.event.recurrence);
            const saved = editingSeries
              ? calendarStore.saveRecurring(event, scope, eventDialog.occurrenceDate)
              : calendarStore.save(event);
            if (!saved) {
              setEventDialog(null);
              setSelectedCalendarItem(null);
              setOverlayDetailItem(null);
              announce("Đã cập nhật chuỗi sự kiện.");
              return;
            }
            if (
              selectedCalendarItem?.kind === "event" &&
              (selectedCalendarItem.event.id === saved.id ||
                selectedCalendarItem.event.occurrenceOf === saved.id)
            ) {
              setSelectedCalendarItem({ kind: "event", event: saved });
            }
            if (
              overlayDetailItem?.kind === "event" &&
              (overlayDetailItem.event.id === saved.id ||
                overlayDetailItem.event.occurrenceOf === saved.id)
            ) {
              setOverlayDetailItem({ kind: "event", event: saved });
            }
            setCursor(fromKey(saved.date));
            announce(event.id ? "Đã cập nhật sự kiện." : "Đã tạo sự kiện.");
            setEventDialog(null);
          }}
          onDelete={(id, scope) => {
            const event = calendarStore.events.find((item) => item.id === id);
            if (event) setPendingDelete({
              kind: "event",
              event,
              scope,
              occurrenceDate: eventDialog.mode === "edit" ? eventDialog.occurrenceDate : undefined,
            });
            setEventDialog(null);
          }}
          onClose={() => setEventDialog(null)}
        />
      )}
      {calendarDialog && (
        <CalendarDialog
          initial={calendarDialog.initial}
          accounts={settings.linkedAccounts}
          onSave={(calendar) => {
            calendarStore.saveCalendar(calendar);
            announce(calendar.id ? "Đã cập nhật lịch." : "Đã tạo lịch.");
            setCalendarDialog(null);
          }}
          onDelete={(id) => {
            const calendar = calendarStore.calendars.find((item) => item.id === id);
            if (calendar) setPendingDelete({ kind: "calendar", calendar });
            setCalendarDialog(null);
          }}
          onClose={() => setCalendarDialog(null)}
        />
      )}
      <Modal
        open={resumeActivitiesOpen && activeActivities > 0}
        onClose={() => setResumeActivitiesOpen(false)}
        title="Hoạt động đang ghi"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-fg-muted">Chọn cách xử lý các hoạt động chưa kết thúc khi mở lại ứng dụng.</p>
        <div className="mt-3 space-y-2">
          {activityStore.activities
            .filter((activity) => activity.status === "in_progress")
            .map((activity) => (
              <div key={activity.id} className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-panel px-3 py-2">
                <span className="min-w-0 truncate text-sm font-medium text-fg">{activity.title}</span>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => activityStore.cancelActivity(activity.id)}
                    className="h-8 rounded-[8px] border border-line-control px-2 text-xs font-medium text-fg"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      activityStore.saveActivity({
                        id: activity.id,
                        title: activity.title,
                        type: activity.type,
                        date: activity.date,
                        startTime: activity.startTime,
                        ...activityFinish(activity, new Date()),
                        note: activity.note,
                        status: "completed",
                      })
                    }
                    className="h-8 rounded-[8px] bg-action px-2 text-xs font-semibold text-on-action"
                  >
                    Kết thúc
                  </button>
                </div>
              </div>
            ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setResumeActivitiesOpen(false)}
            className="h-9 rounded-[8px] border border-line-control px-4 text-sm font-medium text-fg"
          >
            Để nguyên
          </button>
        </div>
      </Modal>
      <ScopeDialog
        open={pendingMove !== null}
        title="Chuyển sự kiện lặp"
        message="Áp dụng thay đổi cho những lần nào?"
        onPick={confirmMove}
        onCancel={() => setPendingMove(null)}
      />
      <ScopeDialog
        open={pendingDelete?.kind === "event" && Boolean(pendingDelete.askScope)}
        title="Xóa sự kiện lặp"
        message={pendingDelete?.kind === "event" ? `Xóa những lần nào của “${pendingDelete.event.title}”?` : ""}
        onPick={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
      <ConfirmDialog
        open={pendingDelete !== null && !(pendingDelete.kind === "event" && pendingDelete.askScope)}
        title={pendingDelete?.kind === "task" ? "Xóa công việc?" : pendingDelete?.kind === "event" ? "Xóa sự kiện?" : "Xóa lịch?"}
        message={
          pendingDelete?.kind === "task"
            ? `“${pendingDelete.task.title}” và các công việc con sẽ được chuyển vào Thùng rác.`
            : pendingDelete?.kind === "event"
              ? deleteEventMessage(pendingDelete)
              : pendingDelete?.kind === "calendar"
                ? `Các sự kiện trong “${pendingDelete.calendar.name}” sẽ được chuyển vào Thùng rác.`
                : ""
        }
        confirmLabel="Xóa"
        onConfirm={() => handleDeleteConfirm()}
        onCancel={() => setPendingDelete(null)}
      />
      <MobileFloatingNav
        section={section}
        onSelectSection={setSection}
        badges={{
          tasks: taskStore.tasks.filter((task) => task.parentId === null && !task.done).length,
          countdown: countdownItems.length,
          activity: activeActivities,
        }}
        search={search}
        onSearchChange={setSearch}
        onCreateEvent={flatCalendar ? () => openCreateEvent() : undefined}
        onToday={flatCalendar && isAwayFromToday(view, cursor, today, settings.weekStart) ? () => setCursor(today) : undefined}
        todayDate={today.getDate()}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

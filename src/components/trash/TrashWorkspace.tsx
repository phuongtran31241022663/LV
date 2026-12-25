import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { useActivityStore } from "../../lib/activityStore";
import { type CalEvent } from "../../lib/calendars";
import { useCalendarStore } from "../../lib/store";
import { useTaskStore, type TrashedTask } from "../../lib/taskStore";

export function TrashWorkspace({
  events,
  tasks,
  activities,
  onRestoreEvent,
  onRestoreTask,
  onRestoreActivity,
  onDeleteEvent,
  onDeleteTask,
  onDeleteActivity,
  onEmptyTrash,
}: {
  events: ReturnType<typeof useCalendarStore>["trashEvents"];
  tasks: ReturnType<typeof useTaskStore>["trashTasks"];
  activities: ReturnType<typeof useActivityStore>["trashActivities"];
  onRestoreEvent: (event: CalEvent) => void;
  onRestoreTask: (task: TrashedTask) => void;
  onRestoreActivity: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onDeleteActivity: (id: string) => void;
  onEmptyTrash: () => void;
}) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const totalCount = events.length + tasks.filter((item) => item.parentId === null).length + activities.length;

  return (
    <main id="main" className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-fg">Thùng rác</h1>
            <p className="text-sm text-fg-muted">Mục đã xóa được giữ 90 ngày rồi tự động xóa vĩnh viễn.</p>
          </div>
          {totalCount > 0 && (
            confirmEmpty ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-alert">Xóa vĩnh viễn tất cả?</span>
                <button
                  type="button"
                  onClick={() => {
                    onEmptyTrash();
                    setConfirmEmpty(false);
                  }}
                  className="h-9 rounded-[8px] bg-alert px-3 text-xs font-semibold text-white hover:opacity-90"
                >
                  Xác nhận xóa hết
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="h-9 rounded-[8px] border border-line-control bg-panel px-3 text-xs font-medium text-fg hover:bg-panel-soft"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-alert/40 bg-panel px-3 text-xs font-semibold text-alert hover:bg-alert/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa hết thùng rác ({totalCount})
              </button>
            )
          )}
        </div>
        <div className="space-y-2">
          {[
            ...events.map((item) => ({ id: item.id, title: item.title, kind: "Sự kiện", restore: () => onRestoreEvent(item), remove: () => onDeleteEvent(item.id) })),
            ...tasks.filter((item) => item.parentId === null).map((item) => ({ id: item.id, title: item.title, kind: "Công việc", restore: () => onRestoreTask(item), remove: () => onDeleteTask(item.id) })),
            ...activities.map((item) => ({ id: item.id, title: item.title, kind: "Hoạt động", restore: () => onRestoreActivity(item.id), remove: () => onDeleteActivity(item.id) })),
          ].map((item) => (
            <article key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-line bg-panel p-4">
              <div><h2 className="font-medium text-fg">{item.title}</h2><p className="text-xs text-fg-muted">{item.kind}</p></div>
              <div className="flex gap-2">
                <button type="button" onClick={item.restore} className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-action/35 bg-app px-3 text-sm font-medium text-fg hover:border-action"><RotateCcw className="h-4 w-4" /> Khôi phục</button>
                <button type="button" onClick={item.remove} aria-label={`Xóa vĩnh viễn ${item.title}`} className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-alert/35 px-3 text-sm font-medium text-alert hover:bg-alert/10"><Trash2 className="h-4 w-4" /> Xóa vĩnh viễn</button>
              </div>
            </article>
          ))}
          {totalCount === 0 && <p className="rounded-[8px] border border-dashed border-line p-8 text-center text-sm text-fg-muted">Thùng rác đang trống.</p>}
        </div>
      </div>
    </main>
  );
}

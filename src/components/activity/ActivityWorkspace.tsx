import { formatDateVi, fromKey, toKey } from "../../lib/date";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { activityDurationMinutes, useActivityStore } from "../../lib/activityStore";
import { activityFinish } from "../../domain/activityFinish";

export function ActivityWorkspace({
  activities,
  onSave,
  onCancel,
  onDelete,
}: {
  activities: ReturnType<typeof useActivityStore>["activities"];
  onSave: ReturnType<typeof useActivityStore>["saveActivity"];
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toKey(new Date()));
  const [type, setType] = useState<"point" | "range">("range");
  const [startTime, setStartTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  const [endTime, setEndTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function currentHHmm() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Nhập tên hoạt động trước khi lưu.");
      return;
    }
    if (type === "range" && !startTime) {
      setError("Hoạt động theo khoảng thời gian cần có giờ bắt đầu.");
      return;
    }
    if (type === "range" && endTime && endTime < startTime) {
      setError("Giờ kết thúc không thể trước giờ bắt đầu.");
      return;
    }
    onSave({
      title: title.trim(),
      type,
      date,
      startTime: startTime || null,
      endDate: endTime ? date : null,
      endTime: endTime || null,
      note: note.trim(),
      status: type === "range" ? (endTime ? "completed" : "in_progress") : null,
    });
    setTitle("");
    setStartTime(currentHHmm());
    setEndTime("");
    setNote("");
    setError("");
  }

  function finishNow(activity: ReturnType<typeof useActivityStore>["activities"][number]) {
    onSave({
      id: activity.id,
      title: activity.title,
      type: activity.type,
      date: activity.date,
      startTime: activity.startTime,
      ...activityFinish(activity, new Date()),
      note: activity.note,
      status: "completed",
    });
  }

  return (
    <main id="main" className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-fg">Hoạt động</h1>
            <p className="text-sm text-fg-muted">Ghi nhận theo thời điểm hoặc khoảng thời gian thực tế.</p>
          </div>
          <span className="rounded-[8px] border border-action/30 bg-panel px-3 py-2 text-xs font-semibold text-fg-muted">
            {activities.filter((a) => a.status === "in_progress").length} đang ghi
          </span>
        </div>

        <form onSubmit={submit} className="mb-5 grid gap-3 rounded-[8px] border border-action/30 bg-panel p-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-fg">
            Tên hoạt động
            <input
              id="activity-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ví dụ: Đọc tài liệu, Chạy bộ..."
              className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg"
            />
          </label>
          <label className="text-sm font-medium text-fg">
            Kiểu ghi nhận
            <select
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as "point" | "range";
                setType(nextType);
                if (nextType === "range" && !startTime) setStartTime(currentHHmm());
                if (error) setError("");
              }}
              className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg"
            >
              <option value="range">Theo khoảng thời gian</option>
              <option value="point">Ghi nhận một thời điểm</option>
            </select>
          </label>
          <label className="text-sm font-medium text-fg">
            Ngày
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-fg">
              {type === "range" ? "Giờ bắt đầu *" : "Giờ (tùy chọn)"}
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg" />
            </label>
            {type === "range" && (
              <label className="text-sm font-medium text-fg">
                Giờ kết thúc (bỏ trống = đang ghi)
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg" />
              </label>
            )}
          </div>
          <label className="text-sm font-medium text-fg sm:col-span-2">
            Ghi chú (tùy chọn)
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú ngắn cho hoạt động..."
              className="mt-1 h-10 pointer-coarse:h-11 w-full rounded-[8px] border border-line-control bg-app px-3 text-fg"
            />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-alert sm:col-span-2">{error}</p>}
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <button type="submit" className="inline-flex h-10 pointer-coarse:h-11 items-center gap-2 rounded-[8px] bg-action px-4 font-semibold text-on-action hover:bg-action-hover">
              <Plus className="h-4 w-4" />
              {type === "range" && !endTime ? "Bắt đầu ghi khoảng thời gian" : "Ghi nhận hoạt động"}
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {activities.map((activity) => {
            const isPoint = activity.type === "point";
            const isInProgress = activity.status === "in_progress";
            const isCompleted = activity.status === "completed";
            const isCancelled = activity.status === "cancelled";
            const mins = activityDurationMinutes(activity);
            const timeRangeText = `${formatDateVi(fromKey(activity.date))}${
              activity.startTime ? ` · ${activity.startTime}` : ""
            }${
              activity.type === "range"
                ? activity.endTime
                  ? ` – ${activity.endDate && activity.endDate !== activity.date ? `${formatDateVi(fromKey(activity.endDate))} ` : ""}${activity.endTime}`
                  : isInProgress
                    ? " – nay"
                    : ""
                : ""
            }`;

            return (
              <article
                key={activity.id}
                className={`flex items-center justify-between gap-3 rounded-[8px] border border-l-[3px] bg-panel px-4 py-3 ${
                  isInProgress
                    ? "border-cal-amber/45 border-l-cal-amber bg-cal-amber-soft/30"
                    : isCompleted
                      ? "border-cal-green/40 border-l-cal-green"
                      : isCancelled
                        ? "border-alert/35 border-l-alert opacity-80"
                        : "border-cal-pink/35 border-l-cal-pink"
                }`}
              >
                {/* Bên trái: tên (+ khoảng thời gian nếu là Duration) */}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <h2 className="truncate font-semibold text-fg">{activity.title}</h2>
                  {!isPoint && (
                    <span className="shrink-0 text-xs tabular-nums text-fg-muted">
                      {timeRangeText}
                    </span>
                  )}
                </div>

                {/* Bên phải: thời điểm (nếu Moment) hoặc badge trạng thái (nếu Duration) + thao tác */}
                <div className="flex shrink-0 items-center gap-2">
                  {isPoint ? (
                    <span className="rounded-[6px] bg-cal-pink-soft px-3 py-1 text-xs font-semibold tabular-nums text-cal-pink">
                      {timeRangeText}
                    </span>
                  ) : (
                    <>
                      <span
                        className={`rounded-[6px] px-3 py-1 text-xs font-semibold tabular-nums ${
                          isInProgress
                            ? "bg-cal-amber-soft text-cal-amber"
                            : isCompleted
                              ? "bg-cal-green-soft text-cal-green"
                              : "bg-alert/10 text-alert"
                        }`}
                      >
                        {isInProgress
                          ? "Đang diễn ra"
                          : isCompleted
                            ? mins !== null
                              ? `Đã kết thúc · ${mins} phút`
                              : "Đã kết thúc"
                            : "Đã hủy"}
                      </span>
                      {isInProgress && (
                        <>
                          <button
                            type="button"
                            onClick={() => finishNow(activity)}
                            className="h-8 rounded-[8px] border border-cal-green/40 bg-cal-green-soft px-3 text-xs font-semibold text-cal-green hover:opacity-90"
                          >
                            Kết thúc
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(activity.id)}
                            className="h-8 rounded-[8px] border border-alert/35 px-3 text-xs font-semibold text-alert hover:bg-alert/10"
                          >
                            Hủy
                          </button>
                        </>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Xóa ${activity.title}`}
                    onClick={() => onDelete(activity.id)}
                    className="icon-btn border border-line-control text-fg-muted hover:border-alert/40 hover:bg-alert/10 hover:text-alert"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}

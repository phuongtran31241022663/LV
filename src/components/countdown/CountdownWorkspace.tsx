import { formatDateVi } from "../../lib/date";
import { useState } from "react";
import { Clock3 } from "lucide-react";
import { buildCountdown, formatClock } from "../../lib/countdown";

export function CountdownWorkspace({
  items,
  highlightKey,
  now,
  onOpenTask,
  onOpenEvent,
}: {
  items: ReturnType<typeof buildCountdown>;
  /** Mục sắp tới sớm nhất (chưa quá hạn) được làm nổi bật. */
  highlightKey: string | null;
  now: number;
  onOpenTask: (id: string) => void;
  onOpenEvent: (id: string) => void;
}) {
  const [filterKind, setFilterKind] = useState<"all" | "event" | "task">("all");
  const nowDate = new Date(now);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const liveClock = `${pad2(nowDate.getHours())}:${pad2(nowDate.getMinutes())}:${pad2(nowDate.getSeconds())}`;
  const eventCount = items.filter((i) => i.kind === "event").length;
  const taskCount = items.filter((i) => i.kind === "task").length;
  const filtered = filterKind === "all" ? items : items.filter((i) => i.kind === filterKind);

  return (
    <main id="main" className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-fg">Đếm ngược</h1>
            <p className="text-sm text-fg-muted">Công việc và sự kiện sắp đến hạn, cập nhật từng giây.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-[8px] border border-action/40 bg-panel px-3 py-2 text-sm font-semibold text-fg">
              <Clock3 className="h-4 w-4 text-action" />
              <span>{formatDateVi(nowDate)}</span>
              <span className="font-sans tabular-nums text-action">{liveClock}</span>
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-[8px] border border-action/30 bg-panel p-1 text-xs font-semibold">
            {(
              [
                { id: "all", label: `Tất cả (${items.length})` },
                { id: "event", label: `Sự kiện (${eventCount})` },
                { id: "task", label: `Công việc (${taskCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterKind(tab.id)}
                className={`rounded-[6px] px-3 py-2 transition-colors pointer-coarse:min-h-11 ${
                  filterKind === tab.id
                    ? "bg-action text-on-action"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-line bg-panel p-10 text-center">
            <Clock3 className="mx-auto mb-3 h-6 w-6 text-fg-subtle" />
            <p className="font-medium text-fg">Chưa có mục nào cần đếm ngược</p>
            <p className="mt-1 text-sm text-fg-muted">Sự kiện và công việc có ngày hoặc giờ sắp tới sẽ xuất hiện ở đây.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => {
              const open = () => item.kind === "task" ? onOpenTask(item.id) : onOpenEvent(item.id);
              const diff = item.target.getTime() - now;
              const earliest = item.key === highlightKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={open}
                  className={`group rounded-[8px] border p-4 text-left transition-transform hover:-translate-y-0.5 ${
                    earliest
                      ? "border-2 border-action bg-action/5 sm:col-span-2"
                      : diff <= 0
                        ? "border-alert/45 border-l-[3px] border-l-alert bg-alert/5 hover:border-alert"
                        : item.kind === "task"
                          ? "border-cal-blue/35 border-l-[3px] border-l-cal-blue bg-panel hover:border-cal-blue"
                          : "border-cal-teal/35 border-l-[3px] border-l-cal-teal bg-panel hover:border-cal-teal"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-[8px] px-2 py-1 text-xs font-semibold ${
                        item.kind === "task" ? "bg-cal-blue-soft text-cal-blue" : "bg-cal-teal-soft text-cal-teal"
                      }`}>
                        {item.kind === "task" ? "Công việc" : "Sự kiện"}
                      </span>
                      {earliest && (
                        <span className="rounded-[8px] bg-action px-3 py-1 text-xs font-semibold text-on-action">
                          Ưu tiên · Sớm nhất
                        </span>
                      )}
                      {diff <= 0 && (
                        <span className="rounded-[8px] bg-alert/15 px-2 py-1 text-xs font-semibold text-alert">
                          Quá hạn
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-medium text-fg-subtle">{formatDateVi(item.target)}</span>
                  </div>
                  <h2 className="mt-3 line-clamp-2 text-lg font-semibold text-fg">{item.title}</h2>
                  <p className={`mt-2 font-sans font-bold tabular-nums ${earliest ? "text-2xl" : "text-xl"} ${
                    diff <= 0 ? "text-alert" : "text-action"
                  }`}>
                    {diff <= 0 ? "-" : ""}{formatClock(diff)}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

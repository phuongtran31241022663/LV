import { Trash2, X } from "lucide-react";
import { useId, useState } from "react";
import { TONE_STYLES, type Tone } from "../../lib/calendars";
import { inputToMinutes, minutesToInput } from "../../lib/date";
import type { Task, TaskInput } from "../../lib/tasks";
import { useDialogA11y } from "../ui/useDialogA11y";

export type TaskDialogState = { mode: "create"; defaults?: Partial<TaskInput> } | { mode: "edit"; task: Task };

const TONES: Tone[] = ["blue", "green", "coral", "amber", "pink", "teal"];

function toDatetimeLocalValue(epochMs: number): string {
  const d = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TaskFormDialog({
  state,
  accounts,
  onSave,
  onRequestDelete,
  onClose,
}: {
  state: TaskDialogState;
  accounts: { email: string; name: string }[];
  onSave: (input: TaskInput) => void;
  onRequestDelete?: (task: Task) => void;
  onClose: () => void;
}) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onClose);
  const titleId = useId();
  const uid = useId();
  const initial = state.mode === "edit" ? state.task : null;
  const defs = state.mode === "create" ? state.defaults : undefined;

  const [title, setTitle] = useState(initial?.title ?? defs?.title ?? "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? defs?.dueDate ?? "");
  const [hasTime, setHasTime] = useState(
    initial ? initial.dueTime !== null : defs?.dueTime !== null && defs?.dueTime !== undefined,
  );
  const [dueTime, setDueTime] = useState(
    initial?.dueTime !== null && initial?.dueTime !== undefined
      ? minutesToInput(initial.dueTime)
      : "17:00",
  );
  const [important, setImportant] = useState(initial?.important ?? defs?.important ?? false);
  const [urgent, setUrgent] = useState(initial?.urgent ?? defs?.urgent ?? false);
  const [color, setColor] = useState<Tone>(initial?.color ?? defs?.color ?? "blue");
  const [note, setNote] = useState(initial?.note ?? defs?.note ?? "");
  const [googleAccountEmail, setGoogleAccountEmail] = useState(
    initial?.googleAccountEmail ?? defs?.googleAccountEmail ?? "",
  );
  const [completedAtInput, setCompletedAtInput] = useState(
    initial?.done && initial.completedAt ? toDatetimeLocalValue(initial.completedAt) : "",
  );
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Vui lòng nhập tên công việc.");
      return;
    }
    const parsedCompletedAt =
      initial?.done && completedAtInput ? new Date(completedAtInput).getTime() : initial?.completedAt ?? null;
    onSave({
      id: initial?.id,
      title: title.trim(),
      dueDate: dueDate || null,
      dueTime: dueDate && hasTime ? inputToMinutes(dueTime) : null,
      important,
      urgent,
      color,
      note: note.trim(),
      googleAccountEmail: googleAccountEmail || null,
      completedAt: Number.isFinite(parsedCompletedAt) ? parsedCompletedAt : null,
    });
    onClose();
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--c-scrim)] p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[8px] border border-line bg-app shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id={titleId} className="font-display text-xl font-bold text-fg">
            {initial ? "Sửa công việc" : "Tạo công việc"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="icon-btn text-fg-muted hover:bg-line/40 hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-[8px] border border-alert/40 bg-alert/10 px-3 py-2 text-xs font-medium text-alert">
              {error}
            </div>
          )}

          <div>
            <label htmlFor={`${uid}-f1`} className="mb-1 block text-xs font-semibold text-fg-muted">Tiêu đề *</label>
            <input id={`${uid}-f1`}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Nộp báo cáo giữa kỳ"
              className="h-9 w-full rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg focus:border-action"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-f2`} className="mb-1 block text-xs font-semibold text-fg-muted">Ngày hạn</label>
              <input id={`${uid}-f2`}
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const v = e.target.value;
                  setDueDate(v);
                  if (!v) setHasTime(false);
                }}
                className="h-9 w-full rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor={`${uid}-time`} className="mb-1 block text-xs font-semibold text-fg-muted">Giờ hạn</label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label="Đặt giờ hạn"
                  checked={hasTime}
                  disabled={!dueDate}
                  onChange={(e) => setHasTime(e.target.checked)}
                  className="h-4 w-4 accent-action"
                />
                <input
                  id={`${uid}-time`}
                  type="time"
                  value={dueTime}
                  disabled={!dueDate || !hasTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="h-9 flex-1 rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg tabular-nums disabled:opacity-45"
                />
              </div>
            </div>
          </div>

          {initial?.done && (
            <div>
              <label htmlFor={`${uid}-f3`} className="mb-1 block text-xs font-semibold text-fg-muted">
                Hoàn thành lúc (có thể sửa tay)
              </label>
              <input id={`${uid}-f3`}
                type="datetime-local"
                value={completedAtInput}
                onChange={(e) => setCompletedAtInput(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg tabular-nums"
              />
            </div>
          )}

          <div>
            <p id={`${uid}-priority`} className="mb-2 block text-xs font-semibold text-fg-muted">
              Mức ưu tiên
            </p>
            <div role="group" aria-labelledby={`${uid}-priority`} className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 rounded-[8px] border border-line-control bg-panel px-3 py-2 text-sm text-fg">
                <input
                  type="checkbox"
                  checked={important}
                  onChange={(e) => setImportant(e.target.checked)}
                  className="h-4 w-4 accent-action"
                />
                Quan trọng
              </label>
              <label className="inline-flex items-center gap-2 rounded-[8px] border border-line-control bg-panel px-3 py-2 text-sm text-fg">
                <input
                  type="checkbox"
                  checked={urgent}
                  onChange={(e) => setUrgent(e.target.checked)}
                  className="h-4 w-4 accent-action"
                />
                Khẩn cấp
              </label>
            </div>
          </div>

          <div>
            <p id={`${uid}-color`} className="mb-2 block text-xs font-semibold text-fg-muted">Màu sắc</p>
            <div role="group" aria-labelledby={`${uid}-color`} className="flex items-center gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setColor(t)}
                  aria-label={TONE_STYLES[t].label}
                  className={`h-6 w-6 rounded-full ${TONE_STYLES[t].dot} ${
                    color === t ? "ring-2 ring-fg ring-offset-2 ring-offset-app" : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-f4`} className="mb-1 block text-xs font-semibold text-fg-muted">Mô tả</label>
            <textarea id={`${uid}-f4`}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú chi tiết..."
              className="w-full rounded-[8px] border border-line-control bg-panel p-3 text-sm text-fg"
            />
          </div>

          {accounts.length > 0 && (
            <div>
              <label htmlFor={`${uid}-f5`} className="mb-1 block text-xs font-semibold text-fg-muted">Đồng bộ Google Tasks</label>
              <select id={`${uid}-f5`}
                value={googleAccountEmail}
                onChange={(event) => setGoogleAccountEmail(event.target.value)}
                className="h-9 w-full rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg"
              >
                <option value="">Chỉ lưu trên thiết bị này</option>
                {accounts.map((account) => (
                  <option key={account.email} value={account.email}>
                    {account.email}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-fg-subtle">Task đã liên kết sẽ bị xóa cục bộ khi ngắt tài khoản.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line px-5 py-3">
          {initial && onRequestDelete ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDelete(initial);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm font-medium text-alert hover:bg-alert/10"
            >
              <Trash2 className="h-4 w-4" />
              Xóa
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-line-control bg-panel px-4 text-sm font-medium text-fg hover:bg-line/40"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-9 rounded-[8px] bg-action px-4 text-sm font-semibold text-on-action hover:bg-action-hover"
            >
              Lưu
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

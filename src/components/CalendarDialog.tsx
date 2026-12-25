import { Trash2, X } from "lucide-react";
import { useId, useState } from "react";
import { TONE_STYLES, type CalendarGroup, type Tone } from "../lib/calendars";
import { useDialogA11y } from "./ui/useDialogA11y";

type Props = {
  initial?: CalendarGroup;
  accounts: { email: string; name: string }[];
  onSave: (cal: { id?: string; name: string; tone: Tone; description?: string; accountEmail?: string }) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
};

const TONES: Tone[] = ["blue", "green", "coral", "amber", "pink", "teal"];

export function CalendarDialog({ initial, accounts, onSave, onDelete, onClose }: Props) {
  const dialogRef = useDialogA11y<HTMLFormElement>(true, onClose);
  const titleId = useId();
  const uid = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [tone, setTone] = useState<Tone>(initial?.tone ?? "blue");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [accountEmail, setAccountEmail] = useState(
    initial?.accountEmail ?? accounts[0]?.email ?? "",
  );
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Vui lòng nhập tên lịch.");
      return;
    }
    onSave({
      id: initial?.id,
      name: name.trim(),
      tone,
      description: description.trim(),
      accountEmail,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--c-scrim)] p-4">
      <form
        ref={dialogRef}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-[8px] border border-line bg-app p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="font-display text-2xl font-bold text-fg">
            {initial ? "Chỉnh sửa lịch" : "Thêm lịch mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="icon-btn text-fg-muted hover:bg-panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div>
            <label htmlFor={`${uid}-f1`} className="mb-1 block font-medium text-fg">Tên lịch *</label>
            <input id={`${uid}-f1`}
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              className="w-full rounded-[8px] border border-line-control bg-panel-soft px-3 py-2 text-fg"
            />
          </div>
          <div>
            <span className="mb-2 block font-medium text-fg">Màu hiển thị</span>
            <div className="flex gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  aria-label={`Màu ${TONE_STYLES[t].label}`}
                  aria-pressed={tone === t}
                  className={`h-7 w-7 rounded-[8px] ${TONE_STYLES[t].dot} ${
                    tone === t ? "ring-2 ring-fg ring-offset-2 ring-offset-app" : "opacity-65 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <label htmlFor={`${uid}-account`} className="mb-1 block font-medium text-fg">Tài khoản Google</label>
            <p className="mb-1 text-xs text-fg-subtle">Calendar đã liên kết sẽ đồng bộ hai chiều khi bạn bấm Đồng bộ.</p>
            <select
              id={`${uid}-account`}
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
              className="w-full rounded-[8px] border border-line-control bg-panel-soft px-3 py-2 text-fg"
            >
              <option value="">Chưa liên kết</option>
              {accounts.map((a) => (
                <option key={a.email} value={a.email}>
                  {a.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-f2`} className="mb-1 block font-medium text-fg">Mô tả</label>
            <textarea id={`${uid}-f2`}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[8px] border border-line-control bg-panel-soft px-3 py-2 text-fg"
            />
          </div>
          {error && <p className="text-xs font-medium text-alert">{error}</p>}
        </div>

        <div className="mt-6 flex items-center justify-between">
          {initial && onDelete && initial.id !== "uncategorized" ? (
            <button
              type="button"
              onClick={() => {
                onDelete(initial.id);
                onClose();
              }}
              className="inline-flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium text-alert hover:bg-cal-coral-soft"
            >
              <Trash2 className="h-4 w-4" />
              Xóa lịch
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-line-control bg-panel px-4 py-2 text-sm font-medium text-fg hover:bg-panel-soft"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-[8px] bg-action px-4 py-2 text-sm font-medium text-on-action hover:bg-action-hover"
            >
              Lưu
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

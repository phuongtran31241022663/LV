import { Bell, Plus, Repeat, Trash2, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { CalEvent, CalendarGroup, RecurrenceRule } from "../../lib/calendars";
import { allDayReminderLabel, inputToMinutes, minutesToInput, timedReminderLabel, toKey } from "../../lib/date";
import {
  describeRule,
  presetKeyOf,
  presetRule,
  previewOccurrences,
  RECURRENCE_PRESETS,
  toRRULE,
  WEEKDAY_SHORT,
  type RecurrencePresetKey,
} from "../../lib/rrule";
import { normalizeReminders } from "../../lib/store";
import { defaultAllDayReminders, defaultCalendarId, defaultTimedReminders } from "../../domain/eventDefaults";
import { occurrenceView } from "../../domain/seriesEdit";
import { MAX_OCCURRENCES, seriesStopDate } from "../../domain/seriesLimit";
import { RecurrenceCustomDialog } from "./RecurrenceCustomDialog";
import { useDialogA11y } from "../ui/useDialogA11y";

export type EventDialogState =
  | { mode: "create"; dateKey: string; startMinutes?: number }
  | { mode: "edit"; event: CalEvent; occurrenceDate?: string };

const NO_RULE: RecurrenceRule = { freq: "none", interval: 1, endType: "never" };
const MAX_REMINDERS = 5;
const MAX_REMINDER_MIN = 40320;
const MAX_COUNT = 730;
/** Các mốc nhắc có sẵn cho Event có giờ (phút trước lúc bắt đầu). */
const TIMED_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080, 40320];
/** Mốc nhắc cả ngày ngoài gợi ý (phút trước 00:00 ngày diễn ra). */
const ALL_DAY_OPTIONS = [0, 1440, 2880, 10080, 40320];

function calendarDefaults(calendars: CalendarGroup[], calendarId: string, fallbackMin: number | null): number[] {
  const cal = calendars.find((c) => c.id === calendarId);
  return normalizeReminders(defaultTimedReminders(cal?.defaultReminders, fallbackMin));
}

/** Chuỗi YYYY-MM-DD -> DD/MM/YYYY. */
function fmtDate(key: string): string {
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
}

export function EventFormDialog({
  state,
  calendars,
  defaultReminderMin,
  defaultAllDayReminderTime,
  onSave,
  onDelete,
  onClose,
}: {
  state: EventDialogState;
  calendars: CalendarGroup[];
  defaultReminderMin: number | null;
  /** Giờ "HH:MM" của gợi ý nhắc cả ngày (mặc định 09:00). */
  defaultAllDayReminderTime: string;
  onSave: (input: Omit<CalEvent, "id"> & { id?: string }, scope: "all" | "this" | "following") => void;
  onDelete: (id: string, scope: "all" | "this" | "following") => void;
  onClose: () => void;
}) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onClose);
  const titleId = useId();
  const uid = useId();
  const stored = state.mode === "edit" ? state.event : null;
  // Với chuỗi lặp, form hiển thị ngày của lần đang sửa chứ không phải ngày đầu chuỗi.
  const initial = stored?.recurrence && state.mode === "edit" && state.occurrenceDate
    ? occurrenceView(stored, state.occurrenceDate)
    : stored;
  const createKey = state.mode === "create" ? state.dateKey : "";
  const createStart = state.mode === "create" ? state.startMinutes : undefined;
  const firstCalendarId = initial?.calendarId ?? defaultCalendarId(calendars);
  const initialDate = initial?.date ?? createKey;
  const initialPreset = presetKeyOf(stored?.recurrence, stored?.date ?? createKey);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [date, setDate] = useState(initialDate);
  const [endDate, setEndDate] = useState(initial?.endDate ?? initialDate);
  const [allDay, setAllDay] = useState(initial?.allDay ?? false);
  const [start, setStart] = useState(minutesToInput(initial?.start ?? createStart ?? 9 * 60));
  const [end, setEnd] = useState(
    minutesToInput(initial ? Math.min(initial.end, 1439) : Math.min((createStart ?? 9 * 60) + 60, 1439)),
  );
  const [calendarId, setCalendarId] = useState(firstCalendarId);
  const [location, setLocation] = useState(initial?.location ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [busy, setBusy] = useState<"busy" | "free">(initial?.busy ?? "busy");
  const defaultsFor = (forAllDay: boolean, forCalendarId: string) =>
    forAllDay
      ? defaultAllDayReminders(defaultAllDayReminderTime, defaultReminderMin)
      : calendarDefaults(calendars, forCalendarId, defaultReminderMin);
  const [reminders, setReminders] = useState<number[]>(() =>
    initial ? normalizeReminders(initial.reminders) : defaultsFor(false, firstCalendarId),
  );
  // Mốc đang là mặc định thì đổi theo loại sự kiện; mốc người dùng tự chọn thì giữ.
  const changeAllDay = (next: boolean) => {
    setAllDay(next);
    setReminders((current) =>
      normalizeReminders(current).join() === defaultsFor(!next, calendarId).join() ? defaultsFor(next, calendarId) : current,
    );
  };
  const [preset, setPreset] = useState<RecurrencePresetKey>(initialPreset);
  const [custom, setCustom] = useState<RecurrenceRule | null>(
    initialPreset === "custom" ? (initial?.recurrence ?? null) : null,
  );
  const [customOpen, setCustomOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const [recurrenceScope, setRecurrenceScope] = useState<"all" | "this" | "following">("all");

  // Chưa đụng tới lặp/ngày thì giữ nguyên quy tắc đang có (preset tính lại theo ngày có thể đổi "thứ n").
  const ruleUntouched = initial !== null && preset !== "custom" && preset === initialPreset && date === initialDate;
  const effectiveRule: RecurrenceRule =
    (ruleUntouched ? initial.recurrence : preset === "custom" ? custom : presetRule(preset, date)) ?? NO_RULE;
  const hasRule = effectiveRule.freq !== "none";
  const allDaySuggestion = 1440 - inputToMinutes(defaultAllDayReminderTime || "09:00");

  const errors: string[] = [];
  if (!title.trim()) errors.push("Vui lòng nhập tiêu đề sự kiện.");
  if (!date) errors.push("Chọn ngày bắt đầu.");
  if (!endDate || endDate < date) errors.push("Ngày kết thúc không thể trước ngày bắt đầu.");
  if (!allDay && endDate === date && inputToMinutes(end) < inputToMinutes(start)) {
    errors.push("Giờ kết thúc không thể trước giờ bắt đầu.");
  }
  if (!calendarId) errors.push(calendars.length === 0 ? "Chưa có lịch nào. Hãy thêm lịch trong Cài đặt trước khi tạo sự kiện." : "Chọn một lịch.");
  if (effectiveRule.freq === "weekly" && !effectiveRule.byday?.length) {
    errors.push("Chọn ít nhất một thứ trong tuần.");
  }
  if (effectiveRule.endType === "date" && effectiveRule.endDate && effectiveRule.endDate < date) {
    errors.push("Ngày kết thúc lặp phải sau ngày bắt đầu.");
  }
  if (effectiveRule.endType === "count" && !(Number.isInteger(effectiveRule.count) && (effectiveRule.count ?? 0) >= 1 && (effectiveRule.count ?? 0) <= MAX_COUNT)) {
    errors.push(`Số lần lặp phải từ 1 đến ${MAX_COUNT}.`);
  }
  if (reminders.length > MAX_REMINDERS) errors.push(`Tối đa ${MAX_REMINDERS} thông báo.`);
  if (reminders.some((m) => !Number.isInteger(m) || m < 0 || m > MAX_REMINDER_MIN)) {
    errors.push(`Mỗi thông báo phải từ 0 đến ${MAX_REMINDER_MIN} phút.`);
  }
  if (new Set(reminders).size !== reminders.length) errors.push("Các thông báo không được trùng nhau.");

  const occurrences = hasRule && date ? previewOccurrences(effectiveRule, date, 5) : [];
  const rruleText = toRRULE(effectiveRule, date);
  // 730 lần đếm từ ngày đầu chuỗi. Sửa "Toàn bộ chuỗi" thì đó là ngày đầu chuỗi đang lưu; nếu
  // đồng thời đổi ngày thì chưa biết ngày đầu mới nên không nêu ngày dừng.
  const wholeSeries = Boolean(stored?.recurrence) && recurrenceScope === "all";
  const limitStart = !wholeSeries ? date : date === initialDate ? stored!.date : "";
  const ruleKey = JSON.stringify(effectiveRule);
  const stopDate = useMemo(
    () => (effectiveRule.endType === "never" && effectiveRule.freq !== "none" && limitStart
      ? seriesStopDate(effectiveRule, limitStart)
      : null),
    [ruleKey, limitStart],
  );

  /** Lựa chọn của một dòng nhắc: các mốc có sẵn, trừ mốc đã dùng ở dòng khác. */
  const optionsFor = (index: number): number[] => {
    const pool = allDay ? [allDaySuggestion, ...ALL_DAY_OPTIONS] : TIMED_OPTIONS;
    const taken = reminders.filter((_, i) => i !== index);
    const current = reminders[index];
    return Array.from(new Set([...pool.filter((v) => !taken.includes(v)), current])).sort((a, b) => a - b);
  };
  const labelOf = (minutes: number) => (allDay ? allDayReminderLabel(minutes) : timedReminderLabel(minutes));

  const addCandidates = allDay
    ? [allDaySuggestion, ...ALL_DAY_OPTIONS]
    : [10, 30, 60, 5, 0, 1440, 10080, 15, 120, 2880, 40320];
  const nextAdd = addCandidates.find((v) => !reminders.includes(v));
  const canAddSuggestion = reminders.length < MAX_REMINDERS && !reminders.includes(allDaySuggestion);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (errors.length > 0) {
      setTried(true);
      return;
    }
    onSave({
      id: initial?.id,
      title: title.trim(),
      date,
      endDate: endDate || date,
      allDay,
      start: allDay ? 0 : inputToMinutes(start),
      end: allDay ? 1440 : inputToMinutes(end),
      calendarId,
      location: location.trim(),
      note: note.trim(),
      busy,
      reminders: normalizeReminders(reminders),
      recurrence: hasRule ? effectiveRule : undefined,
    }, hasRule ? recurrenceScope : "all");
    onClose();
  };

  const inputClass = "h-9 w-full rounded-[8px] border border-line-control bg-panel px-3 text-sm text-fg";

  return (
    <>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--c-scrim)] p-4">
        <form onSubmit={handleSubmit} className="w-full max-w-lg rounded-[8px] border border-line bg-app shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id={titleId} className="font-display text-xl font-bold text-fg">
              {initial ? "Chỉnh sửa sự kiện" : "Tạo sự kiện mới"}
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

          <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
            {tried && errors.length > 0 && (
              <div role="alert" className="space-y-1 rounded-[8px] border border-alert/40 bg-alert/10 px-3 py-2 text-xs font-medium text-alert">
                {errors.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
              </div>
            )}

            <div>
              <label htmlFor={`${uid}-f1`} className="mb-1 block text-xs font-semibold text-fg-muted">Tiêu đề *</label>
              <input id={`${uid}-f1`}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Họp nhóm đồ án"
                className={`${inputClass} focus:border-action`}
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-f2`} className="mb-1 block text-xs font-semibold text-fg-muted">Ngày bắt đầu</label>
                <input id={`${uid}-f2`}
                  type="date"
                  value={date}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDate(next);
                    if (!endDate || endDate < next) setEndDate(next);
                  }}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor={`${uid}-f3`} className="mb-1 block text-xs font-semibold text-fg-muted">Ngày kết thúc</label>
                <input id={`${uid}-f3`}
                  type="date"
                  value={endDate}
                  min={date}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-f4`} className="mb-1 block text-xs font-semibold text-fg-muted">Lịch</label>
                <select id={`${uid}-f4`}
                  value={calendarId}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCalendarId(next);
                    // Đổi lịch thì lấy lại mốc nhắc mặc định của lịch đó.
                    setReminders(defaultsFor(allDay, next));
                  }}
                  className={inputClass}
                >
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${uid}-f5`} className="mb-1 block text-xs font-semibold text-fg-muted">Trạng thái</label>
                <select id={`${uid}-f5`} value={busy} onChange={(e) => setBusy(e.target.value as "busy" | "free")} className={inputClass}>
                  <option value="busy">Bận</option>
                  <option value="free">Rảnh</option>
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-fg">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => changeAllDay(e.target.checked)}
                className="h-4 w-4 rounded-[4px] accent-action"
              />
              Cả ngày
            </label>

            {!allDay && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`${uid}-f6`} className="mb-1 block text-xs font-semibold text-fg-muted">Bắt đầu</label>
                  <input id={`${uid}-f6`} type="time" value={start} onChange={(e) => setStart(e.target.value)} className={`${inputClass} tabular-nums`} />
                </div>
                <div>
                  <label htmlFor={`${uid}-f7`} className="mb-1 block text-xs font-semibold text-fg-muted">Kết thúc</label>
                  <input id={`${uid}-f7`} type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={`${inputClass} tabular-nums`} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div>
                <label htmlFor={`${uid}-repeat`} className="mb-1 block text-xs font-semibold text-fg-muted">Lặp lại</label>
                <div className="flex gap-2">
                  <select
                    id={`${uid}-repeat`}
                    value={preset}
                    onChange={(e) => {
                      const key = e.target.value as RecurrencePresetKey;
                      // "Tùy chỉnh" mở hộp thoại; lựa chọn chỉ có hiệu lực khi bấm Xong.
                      if (key === "custom") setCustomOpen(true);
                      else setPreset(key);
                    }}
                    className={`${inputClass} min-w-0 flex-1`}
                  >
                    {RECURRENCE_PRESETS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  {preset === "custom" && (
                    <button
                      type="button"
                      onClick={() => setCustomOpen(true)}
                      className="h-9 shrink-0 rounded-[8px] px-2 text-xs font-medium text-action hover:underline"
                    >
                      Sửa tùy chỉnh
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 rounded-[8px] border border-line bg-panel p-3 text-xs">
                <p className="flex items-center gap-2 text-sm font-medium text-fg">
                  <Repeat className="h-3.5 w-3.5 text-action" />
                  {describeRule(effectiveRule, date)}
                </p>
                {hasRule && (
                  <>
                    <ol className="space-y-1 text-fg-muted">
                      {occurrences.map((d) => (
                        <li key={toKey(d)} className="tabular-nums">
                          {WEEKDAY_SHORT[d.getDay()]} {fmtDate(toKey(d))} · {allDay ? "cả ngày" : `${start}–${end}`}
                        </li>
                      ))}
                    </ol>
                    {occurrences.length === 0 && <p className="text-fg-muted">Không có lần nào.</p>}
                    {effectiveRule.endType === "never" && (
                      <p className="text-fg-subtle">
                        Tối đa {MAX_OCCURRENCES} lần, như Google Calendar
                        {stopDate ? `: chuỗi dừng ở ngày ${fmtDate(stopDate)}.` : "."}
                      </p>
                    )}
                  </>
                )}
                <p className="break-all font-mono text-xs text-fg-subtle">
                  {rruleText ?? "Không lặp (không có RRULE)"}
                </p>
              </div>
              {initial && hasRule && (
                <fieldset className="rounded-[8px] border border-line bg-panel p-3">
                  <legend className="px-1 text-xs font-semibold text-fg-muted">Áp dụng cho</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {([
                      ["all", "Toàn bộ chuỗi"],
                      ["this", "Chỉ lần này"],
                      ["following", "Lần này trở đi"],
                    ] as const).map(([value, label]) => (
                      <label key={value} className="flex cursor-pointer items-center gap-2 rounded-[8px] border border-line-control px-2 py-2 text-xs text-fg">
                        <input
                          type="radio"
                          name="recurrenceScope"
                          value={value}
                          checked={recurrenceScope === value}
                          onChange={() => setRecurrenceScope(value)}
                          className="accent-action"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
                  <Bell className="h-3.5 w-3.5" />
                  Thông báo (tối đa {MAX_REMINDERS})
                </label>
                {reminders.length < MAX_REMINDERS && (
                  <button
                    type="button"
                    disabled={nextAdd === undefined}
                    onClick={() => nextAdd !== undefined && setReminders((r) => [...r, nextAdd])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-action hover:underline disabled:opacity-45"
                  >
                    <Plus className="h-3 w-3" /> Thêm thông báo
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {reminders.length === 0 && <span className="text-xs text-fg-subtle">Không nhắc</span>}
                {reminders.map((minutes, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={minutes}
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        setReminders((r) => r.map((x, i) => (i === idx ? value : x)));
                      }}
                      aria-label={`Thông báo ${idx + 1}`}
                      className={`${inputClass} min-w-0 flex-1`}
                    >
                      {optionsFor(idx).map((v) => (
                        <option key={v} value={v}>
                          {labelOf(v)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setReminders((r) => r.filter((_, i) => i !== idx))}
                      aria-label={`Xóa thông báo ${idx + 1}`}
                      className="icon-btn text-fg-subtle hover:text-alert"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {allDay ? (
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-fg-subtle">
                    Cả ngày: số phút tính từ 00:00 ngày diễn ra (VD. 900 = 1 ngày trước lúc 09:00).
                  </p>
                  {canAddSuggestion && (
                    <button
                      type="button"
                      onClick={() => setReminders((r) => [...r, allDaySuggestion])}
                      className="text-xs font-medium text-action hover:underline"
                    >
                      + Thêm gợi ý: {allDayReminderLabel(allDaySuggestion)}
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-fg-subtle">Mốc nhắc tính trước lúc bắt đầu.</p>
              )}
            </div>

            <div>
              <label htmlFor={`${uid}-f8`} className="mb-1 block text-xs font-semibold text-fg-muted">Địa điểm</label>
              <input id={`${uid}-f8`}
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Phòng họp, địa chỉ..."
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor={`${uid}-f9`} className="mb-1 block text-xs font-semibold text-fg-muted">Ghi chú</label>
              <textarea id={`${uid}-f9`}
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-[8px] border border-line-control bg-panel p-3 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            {initial ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initial.id, recurrenceScope);
                  onClose();
                }}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm font-medium text-alert hover:bg-alert/10"
              >
                <Trash2 className="h-4 w-4" />
                Đưa vào Thùng rác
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

      {customOpen && (
        <RecurrenceCustomDialog
          startDate={date}
          initial={custom ?? presetRule(preset, date) ?? NO_RULE}
          onConfirm={(rule) => {
            setCustom(rule);
            setPreset("custom");
            setCustomOpen(false);
          }}
          onCancel={() => setCustomOpen(false)}
        />
      )}
    </>
  );
}

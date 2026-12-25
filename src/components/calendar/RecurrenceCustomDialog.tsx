import { useId, useState } from "react";
import type { RecurrenceFreq, RecurrenceRule } from "../../lib/calendars";
import { describeRule, nthOfMonth, parseDateKey, toRRULE, WEEKDAY_SHORT } from "../../lib/rrule";
import { toKey } from "../../lib/date";
import { useDialogA11y } from "../ui/useDialogA11y";

const MAX_COUNT = 730;
// Thứ theo thứ tự hiển thị T2..CN (mã RRULE).
const DAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
const DAY_INDEX = [1, 2, 3, 4, 5, 6, 0]; // map sang getDay()
const UNITS: { value: Exclude<RecurrenceFreq, "none">; label: string }[] = [
  { value: "daily", label: "ngày" },
  { value: "weekly", label: "tuần" },
  { value: "monthly", label: "tháng" },
  { value: "yearly", label: "năm" },
];
const WEEKDAY_NAMES = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

/** Hộp thoại tùy chỉnh lặp lại: khoảng cách, thứ, tháng theo ngày/thứ n, kết thúc. */
export function RecurrenceCustomDialog({
  startDate,
  initial,
  onConfirm,
  onCancel,
}: {
  startDate: string;
  initial: RecurrenceRule;
  onConfirm: (rule: RecurrenceRule) => void;
  onCancel: () => void;
}) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onCancel);
  const titleId = useId();
  const start = parseDateKey(startDate);
  const [freq, setFreq] = useState<Exclude<RecurrenceFreq, "none">>(
    initial.freq === "none" ? "weekly" : initial.freq,
  );
  const [intervalText, setIntervalText] = useState(String(initial.interval));
  const [byday, setByday] = useState<string[]>(
    initial.byday?.length ? initial.byday : [DAY_CODES[DAY_INDEX.indexOf(start.getDay())]],
  );
  const [monthMode, setMonthMode] = useState<"dom" | "nth">(initial.monthMode ?? "nth");
  const [endType, setEndType] = useState<RecurrenceRule["endType"]>(initial.endType);
  const [endDate, setEndDate] = useState(initial.endDate ?? toKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 30)));
  const [countText, setCountText] = useState(String(initial.count ?? 10));

  const intervalNum = Number(intervalText);
  const countNum = Number(countText);
  const intervalOk = Number.isInteger(intervalNum) && intervalNum >= 1 && intervalNum <= 99;
  const countOk = Number.isInteger(countNum) && countNum >= 1 && countNum <= MAX_COUNT;

  // Quy tắc nháp, tính lại theo ngày bắt đầu hiện tại (thứ n trong tháng).
  const draft: RecurrenceRule = {
    freq,
    interval: intervalOk ? intervalNum : 1,
    endType,
    endDate: endType === "date" ? endDate : undefined,
    count: endType === "count" ? countNum : undefined,
    byday: freq === "weekly" ? byday : undefined,
    monthMode: freq === "monthly" ? monthMode : undefined,
    nth: freq === "monthly" && monthMode === "nth" ? nthOfMonth(start) : undefined,
  };

  const errors: string[] = [];
  if (!intervalOk) errors.push("Khoảng cách phải từ 1 đến 99.");
  if (freq === "weekly" && byday.length === 0) errors.push("Chọn ít nhất một thứ trong tuần.");
  if (endType === "date" && (!endDate || endDate < startDate)) errors.push("Ngày kết thúc lặp phải sau ngày bắt đầu.");
  if (endType === "count" && !countOk) errors.push(`Số lần lặp phải từ 1 đến ${MAX_COUNT}.`);

  const toggleDay = (code: string) => {
    setByday((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const monthLabels = {
    dom: `Ngày ${start.getDate()} hằng tháng`,
    nth: `${WEEKDAY_NAMES[start.getDay()]} ${
      nthOfMonth(start) === -1 ? "cuối cùng" : `thứ ${nthOfMonth(start)}`
    } hằng tháng`,
  };

  return (
    <div ref={dialogRef} className="fixed inset-0 z-[60] flex items-center justify-center bg-[var(--c-scrim)] p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (errors.length === 0) onConfirm(draft);
        }}
        className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-[8px] border border-line bg-app p-5 shadow-xl"
      >
        <h3 id={titleId} className="font-display text-xl font-bold text-fg">Tùy chỉnh lặp lại</h3>

        <div className="flex flex-wrap items-center gap-2 text-sm text-fg">
          <span>Lặp lại mỗi</span>
          <input
            type="number"
            min={1}
            max={99}
            value={intervalText}
            onChange={(e) => setIntervalText(e.target.value)}
            aria-label="Khoảng cách"
            className="h-9 w-20 rounded-[8px] border border-line-control bg-panel px-2 text-sm text-fg tabular-nums"
          />
          <select
            value={freq}
            onChange={(e) => setFreq(e.target.value as Exclude<RecurrenceFreq, "none">)}
            aria-label="Đơn vị"
            className="h-9 rounded-[8px] border border-line-control bg-panel px-2 text-sm text-fg"
          >
            {UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        {freq === "weekly" && (
          <div>
            <span className="mb-2 block text-xs font-semibold text-fg-muted">Lặp vào các thứ</span>
            <div className="flex flex-wrap gap-2">
              {DAY_CODES.map((code, i) => {
                const pressed = byday.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => toggleDay(code)}
                    className={`h-9 min-w-9 rounded-full px-2 text-xs font-semibold ${
                      pressed ? "bg-action text-on-action" : "border border-line-control bg-panel text-fg hover:bg-line/40"
                    }`}
                  >
                    {WEEKDAY_SHORT[DAY_INDEX[i]]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {freq === "monthly" && (
          <fieldset className="space-y-2 text-sm text-fg">
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Lặp theo</legend>
            {(["dom", "nth"] as const).map((mode) => (
              <label key={mode} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="month-mode"
                  checked={monthMode === mode}
                  onChange={() => setMonthMode(mode)}
                  className="accent-action"
                />
                {monthLabels[mode]}
              </label>
            ))}
          </fieldset>
        )}

        <fieldset className="space-y-2 text-sm text-fg">
          <legend className="mb-1 text-xs font-semibold text-fg-muted">Kết thúc</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="end-type" checked={endType === "never"} onChange={() => setEndType("never")} className="accent-action" />
            Không bao giờ
          </label>
          <label className="flex flex-wrap items-center gap-2">
            <input type="radio" name="end-type" checked={endType === "date"} onChange={() => setEndType("date")} className="accent-action" />
            Vào ngày
            <input
              type="date"
              value={endDate}
              min={startDate}
              disabled={endType !== "date"}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 rounded-[8px] border border-line-control bg-panel px-2 text-sm text-fg disabled:opacity-50"
            />
          </label>
          <label className="flex flex-wrap items-center gap-2">
            <input type="radio" name="end-type" checked={endType === "count"} onChange={() => setEndType("count")} className="accent-action" />
            Sau
            <input
              type="number"
              min={1}
              max={MAX_COUNT}
              value={countText}
              disabled={endType !== "count"}
              onChange={(e) => setCountText(e.target.value)}
              aria-label="Số lần"
              className="h-9 w-24 rounded-[8px] border border-line-control bg-panel px-2 text-sm text-fg tabular-nums disabled:opacity-50"
            />
            lần
          </label>
        </fieldset>

        <div className="rounded-[8px] border border-line bg-panel p-3 text-xs">
          <p className="font-medium text-fg">{describeRule(draft, startDate)}</p>
          <p className="mt-1 break-all font-mono text-fg-muted">{toRRULE(draft, startDate) ?? ""}</p>
        </div>

        {errors.length > 0 && (
          <div className="space-y-1">
            {errors.map((msg) => (
              <p key={msg} className="text-xs font-medium text-alert">
                {msg}
              </p>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-[8px] border border-line-control bg-panel px-4 text-sm font-medium text-fg hover:bg-line/40"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={errors.length > 0}
            className="h-9 rounded-[8px] bg-action px-4 text-sm font-semibold text-on-action hover:bg-action-hover disabled:opacity-45"
          >
            Xong
          </button>
        </div>
      </form>
    </div>
  );
}

import { ChevronLeft, ChevronRight, PanelRight, Plus } from "lucide-react";
import type { DefaultView } from "../../lib/settingsStore";

export const CALENDAR_VIEWS: { id: DefaultView; label: string }[] = [
  { id: "day", label: "Ngày" },
  { id: "week", label: "Tuần" },
  { id: "month", label: "Tháng" },
  { id: "year", label: "Năm" },
  { id: "schedule", label: "Lịch trình" },
];

export function CalendarToolbar({
  title,
  subtitle,
  view,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  showDetails,
  onToggleDetails,
  onCreateEvent,
}: {
  title: string;
  /** Dòng phụ dưới tiêu đề: tuần thứ mấy. */
  subtitle: string;
  view: DefaultView;
  onViewChange: (v: DefaultView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  showDetails: boolean;
  onToggleDetails: () => void;
  onCreateEvent: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-app px-3 py-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onToday}
          className="h-11 rounded-[8px] border border-action/40 bg-panel px-3 text-xs font-semibold text-action hover:border-action hover:bg-action/10 sm:h-8 pointer-coarse:h-11"
        >
          Hôm nay
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Khoảng trước"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-action/30 bg-panel text-fg-muted hover:border-action/65 hover:bg-action/10 hover:text-action sm:h-8 sm:w-8 pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Khoảng sau"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-action/30 bg-panel text-fg-muted hover:border-action/65 hover:bg-action/10 hover:text-action sm:h-8 sm:w-8 pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="ml-1 min-w-0">
          <h1 className="truncate font-display text-xl font-bold leading-tight text-fg sm:text-2xl">
            {title}
          </h1>
          {subtitle && (
            <p className="font-sans text-xs tabular-nums leading-none text-fg-subtle">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCreateEvent}
          aria-label="Tạo sự kiện"
          title="Tạo sự kiện"
          className="inline-flex h-11 items-center gap-1.5 rounded-[8px] bg-action px-3 text-xs font-semibold text-on-action hover:bg-action-hover sm:h-9 pointer-coarse:h-11"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo sự kiện</span>
        </button>
        <button
          type="button"
          onClick={onToggleDetails}
          aria-expanded={showDetails}
          aria-controls="calendar-day-details"
          aria-label={showDetails ? "Ẩn chi tiết ngày" : "Hiện chi tiết ngày"}
          className={`inline-flex h-11 items-center gap-2 rounded-[8px] border px-3 text-xs font-medium sm:h-9 pointer-coarse:h-11 ${
            showDetails
              ? "border-action/50 bg-action/10 text-action"
              : "border-line-control bg-panel text-fg-muted hover:border-action/50 hover:text-action"
          }`}
        >
          <PanelRight className="h-4 w-4" />
          Chi tiết
        </button>
        <div
          role="tablist"
          aria-label="Chế độ xem lịch"
          className="inline-flex rounded-[8px] border border-action/30 bg-panel p-1"
        >
          {CALENDAR_VIEWS.map((v) => {
            const active = view === v.id;
            return (
              <button
                key={v.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onViewChange(v.id)}
                className={`h-11 rounded-[6px] px-3 text-xs font-medium sm:h-7 pointer-coarse:h-11 ${
                  active ? "bg-action text-on-action shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

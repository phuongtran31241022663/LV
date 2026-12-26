import { Plus, Search, Settings, Trash2, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PRIMARY_NAV, type NavBadges, type PrimaryNavSection } from "../lib/navigation";
import type { AppSection } from "./TopHeader";

const STEP_PX = 24;
const TAP_THRESHOLD_PX = 8;

type Props = {
  section: AppSection;
  onSelectSection: (section: AppSection) => void;
  badges: NavBadges;
  search: string;
  onSearchChange: (value: string) => void;
  /** Có giá trị khi đang xem lịch: hiện nút tạo sự kiện. */
  onCreateEvent?: () => void;
  /** Có giá trị khi kỳ đang xem không chứa hôm nay. */
  onToday?: () => void;
  todayDate: number;
};

/** Thứ tự hiển thị trên→dưới khi trượt: kéo lên đi từ Lịch → Hoạt động. */
const VISUAL_ORDER: readonly number[] = PRIMARY_NAV.map((_, index) => PRIMARY_NAV.length - 1 - index);

/**
 * Cụm điều khiển nổi dưới cùng cho mobile/tablet (< lg):
 * - Floating Search Bar nằm dưới cùng (full ngang).
 * - Nút điều hướng nổi nằm ngay phía trên, sát mép phải của search bar.
 * - Không có dấu chevron; nhấn giữ / trượt dọc chuyển mục NGAY LẬP TỨC.
 */
export function MobileFloatingNav({ section, onSelectSection, badges, search, onSearchChange, onCreateEvent, onToday, todayDate }: Props) {
  const [dragging, setDragging] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const pointerIdRef = useRef<number | null>(null);
  const anchorYRef = useRef(0);
  const totalMovedRef = useRef(0);
  const activeIndexRef = useRef(0);

  const primaryIndex = PRIMARY_NAV.findIndex((item) => item.id === section);
  const isPrimary = primaryIndex >= 0;
  const displayIndex = isPrimary ? primaryIndex : 0;
  activeIndexRef.current = displayIndex;

  const activeItem = isPrimary ? PRIMARY_NAV[primaryIndex] : null;
  const CurrentIcon = activeItem ? activeItem.icon : section === "trash" ? Trash2 : Settings;
  const activeBadge = activeItem ? badges[activeItem.id] : undefined;

  const switchToIndex = (index: number) => {
    const next = PRIMARY_NAV[index];
    if (!next) return;
    activeIndexRef.current = index;
    if (next.id !== section) {
      onSelectSection(next.id as PrimaryNavSection);
      navigator.vibrate?.(8);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerIdRef.current = e.pointerId;
    anchorYRef.current = e.clientY;
    totalMovedRef.current = 0;
    setDragging(true);
    setDragOffsetY(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    const dy = e.clientY - anchorYRef.current;
    totalMovedRef.current = Math.max(totalMovedRef.current, Math.abs(dy));

    if (Math.abs(dy) >= STEP_PX) {
      const steps = Math.trunc(dy / STEP_PX);
      const baseIndex = isPrimary ? activeIndexRef.current : 0;
      const nextIndex = Math.max(0, Math.min(PRIMARY_NAV.length - 1, baseIndex - steps));
      anchorYRef.current += steps * STEP_PX;
      setDragOffsetY(e.clientY - anchorYRef.current);
      if (nextIndex !== activeIndexRef.current || !isPrimary) {
        switchToIndex(nextIndex);
      }
      return;
    }
    setDragOffsetY(dy);
  };

  const finishPointer = (e: PointerEvent<HTMLElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    const wasTap = totalMovedRef.current < TAP_THRESHOLD_PX;
    setDragging(false);
    setDragOffsetY(0);
    if (wasTap) {
      const nextIndex = isPrimary ? (primaryIndex + 1) % PRIMARY_NAV.length : 0;
      switchToIndex(nextIndex);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const nextIndex = isPrimary ? Math.min(PRIMARY_NAV.length - 1, primaryIndex + 1) : 0;
      switchToIndex(nextIndex);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = isPrimary ? Math.max(0, primaryIndex - 1) : 0;
      switchToIndex(nextIndex);
    }
  };

  const clampedOffset = Math.max(-6, Math.min(6, dragOffsetY * 0.25));

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 lg:hidden">
      {/* Hàng trên: nút điều hướng nổi nằm cao hơn và sát mép phải của search bar */}
      {onToday && (
        <button
          type="button"
          onClick={onToday}
          aria-label="Về hôm nay"
          className="pointer-events-auto flex h-12 w-12 items-center justify-center self-end rounded-full border border-action bg-app text-base font-bold tabular-nums text-action shadow-lg"
        >
          {todayDate}
        </button>
      )}
      {onCreateEvent && (
        <button
          type="button"
          onClick={onCreateEvent}
          aria-label="Tạo sự kiện"
          className="pointer-events-auto flex h-12 w-12 items-center justify-center self-end rounded-[16px] bg-action text-on-action shadow-lg"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}
      <div className="flex items-end justify-end gap-2">
        <div
          aria-hidden={!dragging}
          className={`flex flex-col items-end gap-1.5 transition-[opacity,transform] duration-200 ease-[var(--ease-out)] ${
            dragging ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0"
          }`}
        >
          {VISUAL_ORDER.map((idx) => {
            const item = PRIMARY_NAV[idx];
            const isCurrent = isPrimary && idx === primaryIndex;
            const badge = badges[item.id];
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-md transition-transform duration-150 ${
                  isCurrent
                    ? `${item.active} scale-105 border-current font-bold`
                    : "scale-95 border-line bg-panel/95 font-medium text-fg-muted"
                }`}
              >
                {badge !== undefined && badge > 0 && (
                  <span className={`rounded-full px-1.5 text-[10px] font-bold leading-4 tabular-nums ${item.badge}`}>
                    {badge}
                  </span>
                )}
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>

        <nav
          tabIndex={0}
          role="tablist"
          aria-orientation="vertical"
          aria-label="Điều hướng nhanh (giữ và trượt lên hoặc xuống để chuyển mục)"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
          onKeyDown={onKeyDown}
          className={`pointer-events-auto flex w-12 cursor-ns-resize touch-none select-none flex-col items-center justify-center rounded-[8px] border bg-panel/90 px-1 backdrop-blur-md transition-[border-color,padding,box-shadow,background-color] duration-200 ease-[var(--ease-out)] ${
            dragging
              ? "border-action bg-panel py-2 shadow-xl"
              : "border-line-control py-1.5 shadow-lg"
          }`}
        >
          <div
            style={{ transform: `translateY(${clampedOffset}px) scale(${dragging ? 1.06 : 1})` }}
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] transition-[transform,background-color,color] duration-150 ${
              activeItem ? activeItem.active : "bg-app text-fg-muted"
            }`}
          >
            <CurrentIcon className="h-5 w-5" />
            {activeBadge !== undefined && activeBadge > 0 && activeItem && (
              <span
                className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums ${activeItem.badge}`}
              >
                {activeBadge}
              </span>
            )}
          </div>

          <div
            aria-hidden="true"
            className={`flex flex-col items-center gap-1 overflow-hidden transition-[max-height,opacity,margin] duration-200 ease-[var(--ease-out)] ${
              dragging ? "mt-2 max-h-12 opacity-100" : "mt-0 max-h-0 opacity-0"
            }`}
          >
            {VISUAL_ORDER.map((idx) => {
              const item = PRIMARY_NAV[idx];
              const isCurrent = isPrimary && idx === primaryIndex;
              return (
                <span
                  key={item.id}
                  className={`rounded-full transition-all duration-150 ${
                    isCurrent
                      ? `h-3 w-1.5 ${item.badge}`
                      : "h-1 w-1 bg-line-control opacity-50"
                  }`}
                />
              );
            })}
          </div>
        </nav>
      </div>

      {/* Hàng dưới cùng: Floating Search Bar */}
      <div className="pointer-events-auto relative w-full">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Tìm sự kiện, công việc hoặc hoạt động"
          placeholder="Tìm sự kiện, công việc…"
          className="h-12 w-full rounded-[8px] border border-line-control bg-panel/95 pl-10 pr-11 text-sm text-fg shadow-lg backdrop-blur-md placeholder:text-fg-subtle focus:border-action focus:bg-app"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Xóa tìm kiếm"
            className="icon-btn absolute right-1 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

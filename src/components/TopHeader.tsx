import {
  Bell,
  EllipsisVertical,
  Menu,
  PanelRight,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  Timer,
  Trash2,
  WifiOff,
  Wifi,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatClock, remainingText, type CountdownItem } from "../lib/countdown";
import { formatDateVi } from "../lib/date";
import type { DefaultView } from "../lib/settingsStore";
import { CALENDAR_VIEWS } from "./calendar/CalendarToolbar";
import type { ThemeMode } from "../lib/theme";

export type AppSection = "calendar" | "tasks" | "countdown" | "activity" | "trash" | "settings";

type Props = {
  search: string;
  onSearchChange: (v: string) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  section: AppSection;
  onSelectSection: (s: AppSection) => void;
  trashCount: number;
  /** Mục sắp tới sớm nhất (Event hoặc Task chưa quá hạn). */
  nextItem: CountdownItem | null;
  /** Danh sách cho chuông thông báo (đã quá hạn + sắp tới). */
  reminders: CountdownItem[];
  now: number;
  onOpenItem: (item: CountdownItem) => void;
  /** Đầu trang lịch trên màn hình hẹp: segment, tiêu đề kỳ, chuông và menu. */
  calendarHeader?: {
    title: string;
    subtitle: string;
    view: DefaultView;
    onViewChange: (view: DefaultView) => void;
    showDetails: boolean;
    onToggleDetails: () => void;
  };
};

const THEME_LABEL: Record<ThemeMode, string> = {
  system: "Chủ đề: theo hệ thống",
  light: "Chủ đề: sáng",
  dark: "Chủ đề: tối",
};

const iconBtn =
  "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-action/30 bg-panel transition-colors hover:border-action/65 sm:h-9 sm:w-9 pointer-coarse:h-11 pointer-coarse:w-11";

function kindClass(kind: CountdownItem["kind"]) {
  return kind === "task"
    ? "bg-cal-blue-soft text-cal-blue"
    : "bg-cal-teal-soft text-cal-teal";
}

export function TopHeader({
  search,
  onSearchChange,
  themeMode,
  onCycleTheme,
  drawerOpen,
  onToggleDrawer,
  section,
  onSelectSection,
  trashCount,
  nextItem,
  reminders,
  now,
  onOpenItem,
  calendarHeader,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const ThemeIcon = themeMode === "light" ? Sun : themeMode === "dark" ? Moon : Monitor;
  const [bellOpen, setBellOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const bellRef = useRef<HTMLDivElement>(null);
  const offline = !online;
  const overdueCount = reminders.filter((item) => item.target.getTime() <= now).length;

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    if (!bellOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!bellRef.current?.contains(e.target as Node)) setBellOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBellOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [bellOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const bell = (
        <div ref={bellRef} className="relative">
          <button
            type="button"
            onClick={() => setBellOpen((v) => !v)}
            title="Thông báo nhắc việc"
            aria-label="Thông báo nhắc việc"
            aria-expanded={bellOpen}
            className={`${iconBtn} ${
              bellOpen ? "bg-panel text-action" : "text-fg-muted hover:bg-panel hover:text-fg"
            }`}
          >
            <Bell className="h-4 w-4" />
            {reminders.length > 0 && (
              <span
                className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${
                  overdueCount > 0 ? "bg-alert" : "bg-cal-amber"
                }`}
              />
            )}
          </button>

          <div
            className={`absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-24px))] origin-top-right rounded-[8px] border border-line bg-app p-3 shadow-lg transition-[opacity,transform] duration-250 ${
              bellOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
            }`}
            aria-hidden={!bellOpen}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-fg">Nhắc việc</h2>
              <span className="text-xs tabular-nums text-fg-subtle">{reminders.length} mục</span>
            </div>
            {reminders.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-line p-3 text-center text-xs text-fg-subtle">
                Chưa có mục nào cần nhắc.
              </p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {reminders.map((item) => {
                  const diff = item.target.getTime() - now;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        tabIndex={bellOpen ? 0 : -1}
                        onClick={() => {
                          setBellOpen(false);
                          onOpenItem(item);
                        }}
                        className={`flex w-full flex-col rounded-[8px] border border-l-[3px] px-3 py-2 text-left transition-colors ${
                          diff <= 0
                            ? "border-alert/40 border-l-alert bg-alert/10 hover:border-alert"
                            : item.kind === "task"
                              ? "border-cal-blue/35 border-l-cal-blue bg-cal-blue-soft/45 hover:border-cal-blue"
                              : "border-cal-teal/35 border-l-cal-teal bg-cal-teal-soft/45 hover:border-cal-teal"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`rounded-[4px] px-2 py-1 text-xs font-semibold ${kindClass(item.kind)}`}
                          >
                            {item.kind === "task" ? "Công việc" : "Sự kiện"}
                          </span>
                          <span className="truncate text-sm font-medium text-fg">{item.title}</span>
                        </span>
                        <span
                          className={`mt-1 text-xs tabular-nums ${diff <= 0 ? "font-semibold text-alert" : "text-fg-muted"}`}
                        >
                          {remainingText(diff)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
  );

  if (calendarHeader) {
    const { title, subtitle, view, onViewChange, showDetails, onToggleDetails } = calendarHeader;
    const pick = (action: () => void) => () => {
      setMenuOpen(false);
      action();
    };
    return (
      <header className="relative z-30 bg-app px-3 pt-3 pb-2">
        <div role="tablist" aria-label="Chế độ xem lịch" className="grid grid-cols-5 rounded-[8px] bg-panel p-1">
          {CALENDAR_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              onClick={() => onViewChange(v.id)}
              className={`h-11 whitespace-nowrap rounded-[6px] text-xs font-medium ${
                view === v.id ? "bg-action font-semibold text-on-action" : "text-fg-muted"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl font-bold leading-tight text-fg">{title}</h1>
            {subtitle && <p className="text-xs tabular-nums text-fg-subtle">{subtitle}</p>}
          </div>
          {offline && (
            <span role="status" aria-label="Mất mạng" className="text-alert">
              <WifiOff className="h-4 w-4" />
            </span>
          )}
          {bell}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Thêm"
              aria-expanded={menuOpen}
              className={`${iconBtn} text-fg-muted`}
            >
              <EllipsisVertical className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-[8px] border border-line bg-app p-1 shadow-lg">
                {nextItem && (
                  <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-panel" onClick={pick(() => onOpenItem(nextItem))}>
                    <Timer className="h-4 w-4 shrink-0 text-action" />
                    <span className="min-w-0 flex-1 truncate">{nextItem.title}</span>
                    <span className="shrink-0 text-xs tabular-nums text-action">{formatClock(nextItem.target.getTime() - now)}</span>
                  </button>
                )}
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-panel" onClick={pick(onToggleDetails)}>
                  <PanelRight className="h-4 w-4" />
                  {showDetails ? "Ẩn chi tiết ngày" : "Chi tiết ngày"}
                </button>
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-panel" onClick={pick(onCycleTheme)}>
                  <ThemeIcon className="h-4 w-4" />
                  {THEME_LABEL[themeMode]}
                </button>
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-panel" onClick={pick(() => onSelectSection("trash"))}>
                  <Trash2 className="h-4 w-4" />
                  Thùng rác{trashCount > 0 ? ` (${trashCount})` : ""}
                </button>
                <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm text-fg hover:bg-panel" onClick={pick(() => onSelectSection("settings"))}>
                  <Settings className="h-4 w-4" />
                  Cài đặt
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-app px-3 lg:px-4">
      {/* Desktop: nút thu gọn sidebar + tìm kiếm (mobile chuyển xuống floating search bar đáy màn) */}
      <div className="hidden items-center gap-2 lg:flex lg:flex-none">
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-label={drawerOpen ? "Đóng thanh bên" : "Mở thanh bên"}
          aria-expanded={drawerOpen}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-action/30 bg-panel text-fg-muted transition-colors hover:border-action/65 hover:bg-panel hover:text-fg pointer-coarse:h-11 pointer-coarse:w-11"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-72 flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Tìm sự kiện, công việc hoặc hoạt động"
            placeholder="Tìm sự kiện, công việc…"
            className="h-9 w-full rounded-[8px] border border-line-control bg-panel pl-9 pr-9 text-sm text-fg placeholder:text-fg-subtle focus:border-action focus:bg-app pointer-coarse:h-11"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Xóa tìm kiếm"
              className="icon-btn absolute right-1 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Giữa: mục sắp tới sớm nhất — đếm ngược đủ giờ:phút:giây, real-time */}
      <div className="flex min-w-0 flex-1 items-center md:justify-center">
        {nextItem ? (
          <button
            type="button"
            onClick={() => onOpenItem(nextItem)}
            title={`${nextItem.kind === "task" ? "Công việc" : "Sự kiện"} sắp tới · ${formatDateVi(nextItem.target)}`}
            aria-label={`Mở ${nextItem.kind === "task" ? "công việc" : "sự kiện"} ${nextItem.title}`}
            className="group inline-flex h-11 min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-[8px] border border-line-control bg-panel px-3 text-left sm:h-9 pointer-coarse:h-11"
          >
            <Timer className="hidden h-4 w-4 shrink-0 text-action sm:block" />
            <span
              className={`hidden shrink-0 rounded-[4px] px-2 py-1 text-xs font-semibold sm:inline-block ${kindClass(nextItem.kind)}`}
            >
              {nextItem.kind === "task" ? "Công việc" : "Sự kiện"}
            </span>
            <span className="min-w-0 truncate text-sm font-medium text-fg">{nextItem.title}</span>
            <span
              aria-live="off"
              className="shrink-0 font-sans text-sm font-semibold tabular-nums text-action"
            >
              {formatClock(nextItem.target.getTime() - now)}
            </span>
          </button>
        ) : (
          <span className="text-xs text-fg-subtle">Không có mục sắp tới</span>
        )}
      </div>

      {/* Phải: mất mạng · chủ đề · thông báo · thùng rác · hồ sơ · cài đặt (cuối cùng) */}
      <div className="flex shrink-0 items-center gap-1">
        <div
          title={
            offline
              ? "Mất kết nối mạng — thay đổi vẫn được lưu trên thiết bị này"
              : "Đang kết nối mạng"
          }
          aria-label={offline ? "Mất mạng" : "Đang trực tuyến"}
          role="status"
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] sm:h-9 sm:w-9 pointer-coarse:h-11 pointer-coarse:w-11 ${
            offline
              ? "w-auto gap-2 bg-alert/10 px-3 text-xs font-semibold text-alert"
              : "text-fg-subtle max-sm:hidden"
          }`}
        >
          {offline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
          {offline && <span className="hidden sm:inline">Mất mạng</span>}
        </div>

        <button
          type="button"
          onClick={onCycleTheme}
          title={THEME_LABEL[themeMode]}
          aria-label={THEME_LABEL[themeMode]}
          className={`${iconBtn} text-fg-muted hover:bg-panel hover:text-fg max-sm:hidden`}
        >
          <ThemeIcon className="h-4 w-4" />
        </button>

        {bell}

        <button
          type="button"
          onClick={() => onSelectSection("trash")}
          title="Thùng rác"
          aria-label="Thùng rác"
          className={`${iconBtn} ${
            section === "trash" ? "bg-panel text-action" : "text-fg-muted hover:bg-panel hover:text-fg"
          }`}
        >
          <Trash2 className="h-4 w-4" />
          {trashCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cal-coral px-1 text-xs font-semibold text-white">
              {trashCount > 99 ? "99+" : trashCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectSection("settings")}
          title="Cài đặt"
          aria-label="Cài đặt"
          className={`${iconBtn} ${
            section === "settings" ? "bg-panel text-action" : "text-fg-muted hover:bg-panel hover:text-fg"
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

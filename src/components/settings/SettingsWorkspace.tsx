import { ArrowLeft, Bell, Calendar as CalendarIcon, Check, ChevronRight, Database, Download, LogOut, Palette, Pencil, Plus, RefreshCw, Upload } from "lucide-react";
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TONE_STYLES, type CalendarGroup } from "../../lib/calendars";
import type { AppSettings, DefaultView } from "../../lib/settingsStore";
import type { ThemeMode } from "../../lib/theme";

type Group = "appearance" | "reminders" | "google" | "calendars" | "data";

const GROUPS: { id: Group; label: string; icon: typeof Palette }[] = [
  { id: "appearance", label: "Giao diện & định dạng", icon: Palette },
  { id: "reminders", label: "Nhắc nhở mặc định", icon: Bell },
  { id: "google", label: "Google", icon: RefreshCw },
  { id: "calendars", label: "Lịch của tôi", icon: CalendarIcon },
  { id: "data", label: "Dữ liệu", icon: Database },
];

const REMINDER_CHOICES = [5, 10, 15, 30, 60, 120, 1440];

function reminderLabel(min: number) {
  if (min >= 1440 && min % 1440 === 0) return `${min / 1440} ngày trước`;
  if (min >= 60 && min % 60 === 0) return `${min / 60} giờ trước`;
  return `${min} phút trước`;
}

const selectClass = "h-11 rounded-[8px] border border-line-control bg-app px-3 text-sm text-fg sm:h-10";

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-250 ${
        checked ? "bg-action" : "bg-line-strong"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-app shadow-xs transition-transform duration-250 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/** `stack`: trên điện thoại đưa nút xuống dưới mô tả và giãn hết chiều ngang. */
function Row({ title, hint, stack, children }: { title: string; hint?: string; stack?: boolean; children: ReactNode }) {
  const titleId = useId();
  // A bare select/input takes the row title as its accessible name.
  const control =
    isValidElement<Record<string, unknown>>(children) && (children.type === "select" || children.type === "input")
      ? cloneElement(children, { "aria-labelledby": titleId })
      : children;
  return (
    <div
      className={`flex justify-between gap-3 border-b border-line py-4 last:border-b-0 ${
        stack ? "flex-col sm:flex-row sm:items-center" : "flex-wrap items-center"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div id={titleId} className="text-sm font-medium text-fg">{title}</div>
        {hint && <div className="mt-1 text-xs text-fg-subtle">{hint}</div>}
      </div>
      {control}
    </div>
  );
}

export function SettingsWorkspace({
  settings,
  onUpdate,
  themeMode,
  onSetTheme,
  calendars,
  onAddCalendar,
  onEditCalendar,
  onToggleCalendar,
  onExport,
  onImportFile,
  googleConfigured,
  googleBusy,
  googleError,
  onGoogleConnect,
  onGoogleSync,
  onGoogleDisconnect,
  driveBusy,
  driveStatus,
  driveError,
  driveLastSyncAt,
  onDriveSync,
  onLogout,
}: {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  themeMode: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  calendars: CalendarGroup[];
  onAddCalendar: () => void;
  onEditCalendar: (calendar: CalendarGroup) => void;
  onToggleCalendar: (id: string) => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  googleConfigured: boolean;
  googleBusy: boolean;
  googleError: string | null;
  onGoogleConnect: () => void;
  onGoogleSync: () => void;
  onGoogleDisconnect: (email: string) => void;
  driveBusy: boolean;
  driveStatus: "idle" | "syncing" | "success" | "error";
  driveError: string | null;
  driveLastSyncAt: number | null;
  onDriveSync: () => void;
  onLogout: () => void;
}) {
  const [group, setGroup] = useState<Group>("appearance");
  // Điện thoại (< md): hiện danh sách mục trước, chạm vào mới mở trang chi tiết.
  const [detailOpen, setDetailOpen] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const pushedHistoryRef = useRef(false);
  // Chuyển màn thì đưa focus theo; trên desktop nút Quay lại bị ẩn nên focus() không có tác dụng.
  useEffect(() => {
    if (detailOpen) backRef.current?.focus();
    else if (wasOpen.current) navRef.current?.querySelector<HTMLElement>("[aria-current]")?.focus();
    wasOpen.current = detailOpen;
  }, [detailOpen]);
  // Trên điện thoại, đồng bộ detailOpen với lịch sử trình duyệt để nút Back của Android quay về danh sách nhóm.
  useEffect(() => {
    const onPopState = () => {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        setDetailOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      pushedHistoryRef.current = false;
    };
  }, []);
  function openGroup(id: Group) {
    setGroup(id);
    if (!detailOpen && window.matchMedia("(max-width: 767px)").matches) {
      window.history.pushState({ lichvietSettingsDetail: true }, "");
      pushedHistoryRef.current = true;
    }
    setDetailOpen(true);
  }
  function closeDetail() {
    if (pushedHistoryRef.current) {
      window.history.back();
      return;
    }
    setDetailOpen(false);
  }
  const [disconnectEmail, setDisconnectEmail] = useState<string | null>(null);
  const reminderOn = settings.defaultEventReminderMin !== null;
  const reminderValue = settings.defaultEventReminderMin ?? 10;
  const reminderChoices = REMINDER_CHOICES.includes(reminderValue)
    ? REMINDER_CHOICES
    : [...REMINDER_CHOICES, reminderValue].sort((a, b) => a - b);

  return (
    <main id="main" className="flex min-h-0 flex-1 flex-col md:flex-row">
      {/* Desktop: sidebar các nhóm. Điện thoại: màn danh sách. */}
      <aside
        aria-label="Nhóm cài đặt"
        className={`min-h-0 overflow-y-auto p-4 pb-40 md:block md:w-64 md:shrink-0 md:border-r md:border-line md:bg-panel md:p-3 ${
          detailOpen ? "hidden" : "flex-1 md:flex-none"
        }`}
      >
        <h1 className="px-1 pb-3 font-display text-2xl font-bold text-fg md:px-2">Cài đặt</h1>
        <nav
          ref={navRef}
          className="flex flex-col overflow-hidden rounded-[8px] border border-line bg-panel md:gap-1 md:overflow-visible md:border-0"
          aria-label="Nhóm cài đặt"
        >
          {GROUPS.map((g) => {
            const Icon = g.icon;
            const active = group === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => openGroup(g.id)}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 shrink-0 items-center gap-3 border-b border-line px-4 text-left text-sm font-medium text-fg last:border-b-0 md:h-10 md:rounded-[8px] md:border-b-0 md:px-3 ${
                  active
                    ? "md:bg-cal-blue-soft md:font-semibold md:text-cal-blue"
                    : "md:text-fg-muted md:hover:bg-app md:hover:text-fg"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0 md:h-4 md:w-4" />
                <span className="min-w-0 flex-1 truncate">{g.label}</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-fg-subtle md:hidden" />
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Nội dung nhóm đang chọn */}
      <section
        key={group}
        aria-label="Nội dung cài đặt"
        className={`min-h-0 flex-1 overflow-y-auto p-4 pb-40 sm:p-6 sm:pb-40 md:block lg:pb-6 ${detailOpen ? "" : "hidden"}`}
      >
        <div className="mx-auto max-w-2xl">
          <button
            ref={backRef}
            type="button"
            onClick={closeDetail}
            className="-ml-2 mb-2 inline-flex h-11 items-center gap-2 rounded-[8px] px-2 text-sm font-semibold text-action md:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
            Cài đặt
          </button>
          {group === "appearance" && (
            <>
              <h2 className="font-display text-xl font-bold text-fg">Giao diện & định dạng</h2>
              <div className="mt-2 rounded-[8px] border border-line bg-panel px-4">
                <Row title="Chủ đề">
                  <div className="inline-flex rounded-[8px] border border-line-control bg-app p-1">
                    {(
                      [
                        ["light", "Sáng"],
                        ["dark", "Tối"],
                        ["system", "Hệ thống"],
                      ] as [ThemeMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onSetTheme(mode)}
                        aria-pressed={themeMode === mode}
                        className={`h-11 rounded-[6px] px-3 text-xs font-medium sm:h-8 ${
                          themeMode === mode ? "bg-action text-on-action" : "text-fg-muted hover:text-fg"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </Row>
                <Row title="Chế độ xem lịch mặc định">
                  <select
                    value={settings.defaultView}
                    onChange={(e) => onUpdate({ defaultView: e.target.value as DefaultView })}
                    className={selectClass}
                  >
                    <option value="day">Ngày</option>
                    <option value="week">Tuần</option>
                    <option value="month">Tháng</option>
                    <option value="year">Năm</option>
                    <option value="schedule">Lịch trình</option>
                  </select>
                </Row>
                <Row title="Ngày bắt đầu tuần">
                  <select
                    value={settings.weekStart}
                    onChange={(e) => onUpdate({ weekStart: Number(e.target.value) as 0 | 1 })}
                    className={selectClass}
                  >
                    <option value={1}>Thứ hai</option>
                    <option value={0}>Chủ nhật</option>
                  </select>
                </Row>
                <Row title="Hiển thị cuối tuần">
                  <Switch
                    label="Hiển thị cuối tuần"
                    checked={settings.showWeekend}
                    onChange={(v) => onUpdate({ showWeekend: v })}
                  />
                </Row>
                <Row title="Định dạng giờ 24 giờ">
                  <Switch
                    label="Định dạng giờ 24 giờ"
                    checked={settings.use24h}
                    onChange={(v) => onUpdate({ use24h: v })}
                  />
                </Row>
                <Row title="Hiện công việc trên lịch">
                  <Switch
                    label="Hiện công việc trên lịch"
                    checked={settings.showTaskLayer}
                    onChange={(v) => onUpdate({ showTaskLayer: v })}
                  />
                </Row>
                <Row stack title="Khóa ứng dụng" hint="Xóa mã phiên cục bộ và yêu cầu nhập lại PIN.">
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] sm:h-10 border border-alert/40 px-3 text-xs font-semibold text-alert hover:bg-alert/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Đăng xuất
                  </button>
                </Row>
              </div>
            </>
          )}

          {group === "reminders" && (
            <>
              <h2 className="font-display text-xl font-bold text-fg">Nhắc nhở mặc định</h2>
              <div className="mt-2 rounded-[8px] border border-line bg-panel px-4">
                <Row title="Nhắc cho sự kiện mới" hint="Tắt để sự kiện mới không có nhắc nhở.">
                  <Switch
                    label="Nhắc cho sự kiện mới"
                    checked={reminderOn}
                    onChange={(v) => onUpdate({ defaultEventReminderMin: v ? reminderValue : null })}
                  />
                </Row>
                {reminderOn && (
                  <Row title="Nhắc sự kiện có giờ">
                    <select
                      value={reminderValue}
                      onChange={(e) => onUpdate({ defaultEventReminderMin: Number(e.target.value) })}
                      className={selectClass}
                    >
                      {reminderChoices.map((min) => (
                        <option key={min} value={min}>
                          {reminderLabel(min)}
                        </option>
                      ))}
                    </select>
                  </Row>
                )}
                <Row title="Nhắc sự kiện cả ngày" hint="Giờ nhắc vào ngày hôm trước.">
                  <input
                    type="time"
                    value={settings.defaultAllDayReminderTime}
                    onChange={(e) => onUpdate({ defaultAllDayReminderTime: e.target.value })}
                    className={`${selectClass} tabular-nums`}
                  />
                </Row>
              </div>
            </>
          )}

          {group === "google" && (
            <>
              <h2 className="font-display text-xl font-bold text-fg">Tài khoản Google</h2>
              <div className="mt-3 rounded-[8px] border border-line bg-panel p-5">
                <p className="text-sm font-semibold text-fg">Đồng bộ Google Calendar và Tasks</p>
                <p className="mt-1 text-sm text-fg-muted">
                  Token chỉ giữ trong bộ nhớ khi ứng dụng đang mở. LichViet không lưu token Google vào máy hoặc bản sao JSON.
                </p>
                {!googleConfigured && (
                  <p className="mt-3 rounded-[8px] border border-cal-amber/40 bg-cal-amber-soft px-3 py-2 text-xs text-cal-amber">
                    Chưa có Client ID trong biến môi trường <code>VITE_GOOGLE_CLIENT_ID</code>.
                  </p>
                )}
                {googleError && <p className="mt-3 text-xs font-medium text-alert">{googleError}</p>}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={onGoogleConnect}
                    disabled={!googleConfigured || googleBusy}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-action px-3 text-xs font-semibold text-on-action hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-45 sm:h-9 sm:w-auto"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${googleBusy ? "animate-spin" : ""}`} />
                    {googleBusy ? "Đang kết nối..." : "Liên kết tài khoản Google"}
                  </button>
                  {settings.linkedAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={onGoogleSync}
                      disabled={!googleConfigured || googleBusy}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] border border-line-control bg-app px-3 text-xs font-semibold text-fg hover:bg-line/40 disabled:cursor-not-allowed disabled:opacity-45 sm:h-9 sm:w-auto"
                    >
                      Đồng bộ ngay
                    </button>
                  )}
                </div>
                <div className="mt-4 space-y-2">
                  {settings.linkedAccounts.map((account) => (
                    <div key={account.email} className="flex flex-col gap-3 rounded-[8px] border border-line bg-app px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-fg">{account.name || account.email}</div>
                        <div className="truncate text-xs text-fg-muted">{account.email} · đồng bộ {new Date(account.syncedAt).toLocaleString("vi-VN")}</div>
                      </div>
                      {disconnectEmail === account.email ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <button type="button" onClick={() => { onGoogleDisconnect(account.email); setDisconnectEmail(null); }} className="h-11 rounded-[8px] bg-alert px-3 text-xs font-semibold text-white sm:h-8">Xác nhận xóa cục bộ</button>
                          <button type="button" onClick={() => setDisconnectEmail(null)} className="h-11 rounded-[8px] border border-line-control px-3 text-xs font-medium text-fg sm:h-8">Hủy</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setDisconnectEmail(account.email)} className="h-11 w-full rounded-[8px] border border-alert/35 px-3 text-xs font-medium text-alert hover:bg-alert/10 sm:h-8 sm:w-auto">Ngắt liên kết</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {group === "calendars" && (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-fg">Lịch của tôi</h2>
                <button
                  type="button"
                  onClick={onAddCalendar}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-action px-3 text-xs font-semibold text-on-action hover:bg-action-hover sm:h-9"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm lịch
                </button>
              </div>
              <ul className="mt-3 space-y-2">
                {calendars.map((calendar) => (
                  <li
                    key={calendar.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-panel p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={!calendar.hidden}
                        aria-label={calendar.hidden ? `Hiện lịch ${calendar.name}` : `Ẩn lịch ${calendar.name}`}
                        onClick={() => onToggleCalendar(calendar.id)}
                        className="icon-btn shrink-0 hover:bg-app"
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 items-center justify-center rounded-[4px] ${
                            !calendar.hidden ? `${TONE_STYLES[calendar.tone].dot} text-on-action` : "border border-line-control"
                          }`}
                        >
                          {!calendar.hidden && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className={`truncate text-sm font-medium ${calendar.hidden ? "text-fg-subtle" : "text-fg"}`}>{calendar.name}</div>
                        {calendar.accountEmail && (
                          <div className="truncate text-xs text-fg-subtle">{calendar.accountEmail}</div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditCalendar(calendar)}
                      aria-label={`Sửa lịch ${calendar.name}`}
                      className="icon-btn text-fg-muted hover:bg-app hover:text-fg"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {group === "data" && (
            <>
              <h2 className="font-display text-xl font-bold text-fg">Dữ liệu cục bộ</h2>
              <div className="mt-2 rounded-[8px] border border-line bg-panel px-4">
                <Row
                  stack
                  title="Đồng bộ nhiều thiết bị"
                  hint="Drive chỉ đồng bộ khi ứng dụng đang mở; khi mất mạng dữ liệu cục bộ vẫn dùng bình thường."
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <div className="text-xs sm:text-right text-fg-muted" role="status" aria-live="polite">
                      {driveStatus === "syncing" && "Đang đồng bộ..."}
                      {driveStatus === "success" && "Đồng bộ thành công"}
                      {driveStatus === "error" && <span className="text-alert">Đồng bộ lỗi: {driveError}</span>}
                      {driveStatus === "idle" && "Chưa đồng bộ trong phiên này"}
                      {driveLastSyncAt && (
                        <div className="mt-1">Lần cuối: {new Date(driveLastSyncAt).toLocaleString("vi-VN")}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={onDriveSync}
                      disabled={driveBusy}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-line-control bg-app px-3 text-xs font-semibold text-fg hover:bg-line/40 disabled:cursor-not-allowed disabled:opacity-45 sm:h-9"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${driveBusy ? "animate-spin" : ""}`} />
                      {driveBusy ? "Đang đồng bộ..." : "Đồng bộ"}
                    </button>
                  </div>
                </Row>
                <Row stack title="Xuất bản sao JSON" hint="PIN và thông tin xác thực Google không được đưa vào tệp.">
                  <button
                    type="button"
                    onClick={onExport}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-line-control bg-app px-3 text-xs font-semibold text-fg hover:bg-line/40 sm:h-9"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Xuất dữ liệu
                  </button>
                </Row>
                <Row stack title="Nhập bản sao JSON" hint="Dữ liệu được hợp nhất; dữ liệu hiện có và PIN không bị xóa.">
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 sm:h-9 rounded-[8px] border border-line-control bg-app px-3 text-xs font-semibold text-fg hover:bg-line/40">
                    <Upload className="h-3.5 w-3.5" />
                    Chọn tệp
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.currentTarget.value = "";
                        if (file) onImportFile(file);
                      }}
                    />
                  </label>
                </Row>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

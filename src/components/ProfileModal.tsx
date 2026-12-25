import { CheckCircle2, Mail, X } from "lucide-react";
import { useId } from "react";
import { useDialogA11y } from "./ui/useDialogA11y";

type Props = {
  open: boolean;
  accounts: { email: string; name: string; syncedAt: number }[];
  defaultEmail: string;
  onOpenSettings: () => void;
  onLogout: () => void;
  onClose: () => void;
};

export function ProfileModal({
  open,
  accounts,
  defaultEmail,
  onOpenSettings,
  onLogout,
  onClose,
}: Props) {
  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose);
  const titleId = useId();
  if (!open) return null;
  const primary = accounts.find((a) => a.email === defaultEmail) ?? accounts[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--c-scrim)] p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-[8px] border border-line bg-app p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="font-display text-2xl font-bold text-fg">Hồ sơ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="icon-btn text-fg-muted hover:bg-panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {primary && (
          <div className="mt-4 flex items-center gap-3 rounded-[8px] border border-line bg-panel p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-action text-sm font-bold text-on-action">
              {primary.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-fg">{primary.name}</div>
              <div className="truncate text-xs text-fg-muted">{primary.email}</div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-[8px] bg-cal-green-soft px-2 py-1 text-xs font-medium text-cal-green">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mặc định
            </span>
          </div>
        )}

        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Tài khoản Google{accounts.length > 0 ? ` · ${accounts.length}` : ""}
          </div>
          <div className="space-y-2">
            {accounts.length === 0 && (
              <p className="rounded-[8px] border border-dashed border-line p-3 text-sm text-fg-muted">
                Chưa có tài khoản Google được liên kết.
              </p>
            )}
            {accounts.map((acc) => (
              <div
                key={acc.email}
                className="flex items-center justify-between rounded-[8px] border border-line bg-panel px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-fg">
                    <Mail className="h-4 w-4 shrink-0 text-fg-subtle" />
                    <span className="truncate">{acc.email}</span>
                  </div>
                  <div className="mt-1 pl-6 text-xs text-fg-subtle">
                    Đồng bộ gần nhất: {new Date(acc.syncedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                {acc.email === defaultEmail && (
                  <span className="shrink-0 rounded-[6px] bg-action/10 px-2 py-1 text-xs font-medium text-action">Mặc định</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-between gap-2">
          <p className="max-w-[15rem] text-xs text-fg-subtle">Quản lý liên kết và bấm Đồng bộ ngay trong Cài đặt.</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="rounded-[8px] bg-action px-4 py-2 text-sm font-medium text-on-action hover:bg-action-hover"
          >
            Quản lý trong Cài đặt
          </button>
        </div>

        <div className="mt-4 flex justify-end border-t border-line pt-4">
          <button
            type="button"
            onClick={onLogout}
            className="rounded-[8px] px-3 py-2 text-sm font-medium text-alert hover:bg-alert/10"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
}

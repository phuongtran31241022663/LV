import { useEffect, useId, useRef, type ReactNode } from "react";
import { RotateCcw, X } from "lucide-react";

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-32px)] ${maxWidth} rounded-[8px] border border-line bg-app p-0 text-fg shadow-xl`}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 id={titleId} className="font-display text-xl font-semibold text-fg">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-fg-muted hover:bg-panel hover:text-fg"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[80dvh] overflow-y-auto p-4">{children}</div>
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm text-fg-muted">{message}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-[8px] border border-line-control bg-panel px-4 py-2 text-sm font-medium text-fg hover:bg-line/40"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-[8px] px-4 py-2 text-sm font-medium text-on-action ${
            danger ? "bg-alert hover:opacity-90" : "bg-action hover:bg-action-hover"
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/** Hỏi phạm vi áp dụng cho chuỗi lặp (chuyển hoặc xóa). */
export function ScopeDialog({
  open,
  title,
  message,
  onPick,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  onPick: (scope: "this" | "following" | "all") => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm text-fg-muted">{message}</p>
      <div className="mt-4 flex flex-col gap-2">
        {([
          ["this", "Chỉ lần này"],
          ["following", "Lần này trở đi"],
          ["all", "Toàn bộ chuỗi"],
        ] as const).map(([scope, label]) => (
          <button
            key={scope}
            type="button"
            onClick={() => onPick(scope)}
            className="h-10 pointer-coarse:h-11 rounded-[8px] border border-line-control px-4 text-sm font-medium text-fg hover:border-action"
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={onCancel} className="h-10 pointer-coarse:h-11 text-sm font-medium text-fg-muted">
          Hủy
        </button>
      </div>
    </Modal>
  );
}

export type ToastState = {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
};

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(id);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+3.5rem)] left-3 right-[72px] z-50 flex items-center justify-between gap-3 rounded-[8px] border border-line-strong bg-fg px-4 py-3 text-sm text-app shadow-lg lg:bottom-6 lg:left-1/2 lg:right-auto lg:max-w-[calc(100vw-24px)] lg:-translate-x-1/2"
    >
      <span>{toast.message}</span>
      {toast.onUndo && (
        <button
          type="button"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-[8px] bg-action px-3 py-1 text-xs font-medium text-on-action hover:bg-action-hover"
          onClick={() => {
            toast.onUndo?.();
            onDismiss();
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {toast.undoLabel ?? "Hoàn tác"}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Đóng thông báo"
        className="pointer-events-auto text-app/70 hover:text-app"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

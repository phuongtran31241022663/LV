import { Undo2, X } from "lucide-react";

export type ToastState = {
  id: number;
  message: string;
  onUndo?: () => void;
};

export function Toast({ toast, onClose }: { toast: ToastState | null; onClose: () => void }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-[8px] border border-line bg-fg px-4 py-3 text-sm text-app shadow-lg"
    >
      <span>{toast.message}</span>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.();
            onClose();
          }}
          className="inline-flex items-center gap-1 rounded-[8px] bg-action px-3 py-1 text-xs font-medium text-on-action hover:bg-action-hover"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Hoàn tác
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thông báo"
        className="icon-btn opacity-75 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

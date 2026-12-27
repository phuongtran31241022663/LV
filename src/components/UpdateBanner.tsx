import { RefreshCw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { applyPwaUpdate, dismissPwaUpdate, subscribePwaUpdate } from "../lib/pwa";

export function UpdateBanner() {
  const [ready, setReady] = useState(false);

  useEffect(() => subscribePwaUpdate(setReady), []);

  if (!ready) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-50 flex justify-center"
    >
      <div className="pointer-events-auto flex max-w-md items-center gap-3 rounded-[8px] border border-line-strong bg-fg px-4 py-2 text-sm text-app shadow-lg">
        <span className="min-w-0 flex-1">Có bản cập nhật mới</span>
        <button
          type="button"
          onClick={applyPwaUpdate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-action px-3 text-xs font-semibold text-on-action hover:bg-action-hover sm:h-8"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Cập nhật
        </button>
        <button
          type="button"
          onClick={dismissPwaUpdate}
          aria-label="Đóng thông báo cập nhật"
          className="icon-btn text-app/70 hover:text-app"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

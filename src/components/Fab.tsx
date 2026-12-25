import { Plus } from "lucide-react";

/**
 * Nút tạo mới (FAB) góc dưới bên phải.
 * - Phím tắt N được xử lý ở App; ở đây chỉ hiển thị ký hiệu.
 * - Luôn giữ nhãn hiển thị để người dùng nhận ra thao tác chính.
 */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} (phím N)`}
      title={`${label} (phím N)`}
      className="fixed bottom-4 right-4 z-30 inline-flex h-14 items-center gap-2 rounded-[8px] bg-action px-4 text-on-action shadow-lg transition-colors duration-250 hover:bg-action-hover sm:bottom-6 sm:right-6"
    >
      <Plus className="h-6 w-6" />
      <span className="text-sm font-semibold">{label}</span>
      <kbd className="hidden rounded-[4px] border border-on-action/40 px-2 py-1 font-sans text-xs font-semibold leading-none sm:inline-block">
        N
      </kbd>
    </button>
  );
}

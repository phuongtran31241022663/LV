/**
 * Những Task cần khôi phục cùng `id`: chính nó và các Task con bị xóa trong cùng lần đó.
 * Task con đã xóa riêng trước đó vẫn nằm trong Thùng rác (FR-TRS-003: khôi phục nguyên trạng).
 */
export function tasksToRestore<T extends { id: string; parentId: string | null; deletedAt: number | null }>(
  rows: T[],
  id: string,
): T[] {
  const target = rows.find((row) => row.id === id);
  if (!target || target.deletedAt === null) return [];
  return rows.filter((row) => row === target || (row.parentId === id && row.deletedAt === target.deletedAt));
}

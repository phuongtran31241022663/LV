// Tiện ích dùng chung cho các store gọi API.

/** Lỗi hiển thị cho App (đổi object mỗi lần lỗi để App biết có lỗi mới). */
export type StoreError = { message: string };

/** Id tạm cho bản ghi mới, đổi sang id thật sau khi POST thành công. */
export function tempId(): string {
  return `tmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Hàng đợi ghi: các thao tác chạy lần lượt. Nhờ vậy một PUT/DELETE gửi cho id tạm
 * luôn chạy sau khi POST đã xong và đã có id thật (xem `idMap` trong từng store).
 */
export function createQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task);
    tail = run.catch(() => undefined);
    return run;
  };
}

/**
 * Thay bản ghi có id `localId` (tạm hoặc thật) bằng bản ghi từ server.
 * Nếu không còn trong danh sách (vd. đã tải lại) thì thêm vào cuối.
 */
export function upsertLocal<T extends { id: string }>(list: T[], localId: string, item: T): T[] {
  if (list.some((x) => x.id === localId)) return list.map((x) => (x.id === localId ? item : x));
  if (list.some((x) => x.id === item.id)) return list.map((x) => (x.id === item.id ? item : x));
  return [...list, item];
}

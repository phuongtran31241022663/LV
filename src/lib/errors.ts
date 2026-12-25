/** Chuyển lỗi lưu trữ/miền thành thông báo ngắn cho giao diện. */
export function errorMessage(reason: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại."): string {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

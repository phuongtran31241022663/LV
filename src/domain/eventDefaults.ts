// Giá trị điền sẵn khi tạo Event (FR-EVT-007, FR-REM-005, FR-REM-006). Logic thuần.

/** Lịch chọn sẵn: lịch đang hiện, để sự kiện vừa tạo không biến mất ngay (FR-CAL-006). */
export function defaultCalendarId(calendars: { id: string; hidden?: boolean }[]): string {
  return (calendars.find((calendar) => !calendar.hidden) ?? calendars[0])?.id ?? "";
}

/**
 * Mốc nhắc của Event có giờ mới: mặc định riêng của Calendar, chưa đặt thì theo Cài đặt.
 * Calendar chưa đặt được lưu là mảng rỗng (chưa có giao diện đặt "lịch này không nhắc").
 */
export function defaultTimedReminders(calendarDefaults: number[] | undefined, settingMin: number | null): number[] {
  if (calendarDefaults?.length) return [...calendarDefaults];
  return settingMin === null ? [] : [settingMin];
}

/**
 * Event cả ngày: nhắc vào giờ `time` ("HH:MM") của NGÀY HÔM TRƯỚC (FR-REM-008, chốt 24/12/2026).
 * Google chỉ nhận mốc trước 00:00 ngày diễn ra nên không biểu diễn được giờ cùng ngày.
 */
export function defaultAllDayReminders(time: string, settingMin: number | null): number[] {
  if (settingMin === null) return []; // đã tắt "Nhắc cho sự kiện mới"
  const [hour, minute] = (time || "09:00").split(":").map(Number);
  return [1440 - (hour! * 60 + minute!)];
}

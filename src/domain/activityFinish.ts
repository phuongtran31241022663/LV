import { pad, toKey } from "../lib/date";

/**
 * Mốc kết thúc khi bấm "Kết thúc" một hoạt động đang ghi: đúng ngày giờ hiện tại
 * (hoạt động có thể đã qua ngày), nhưng không sớm hơn lúc bắt đầu (FR-ACT-005).
 */
export function activityFinish(
  activity: { date: string; startTime: string | null },
  now: Date,
): { endDate: string; endTime: string } {
  const endDate = toKey(now);
  const endTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const startTime = activity.startTime ?? "00:00";
  return `${endDate}T${endTime}` < `${activity.date}T${startTime}`
    ? { endDate: activity.date, endTime: startTime }
    : { endDate, endTime };
}

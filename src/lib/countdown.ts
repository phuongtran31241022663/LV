import type { CalEvent } from "./calendars";
import { pad } from "./date";
import { expandRecurringEvents } from "./rrule";
import type { Task } from "./tasks";

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

function vietnamTime(dateKey: string, dayOffset: number, minuteOfDay: number): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return new Date(Date.UTC(year, month - 1, day + dayOffset, 0, minuteOfDay) - VIETNAM_OFFSET_MS);
}

/**
 * Thời điểm Task bắt đầu quá hạn (US-01 Countdown Management):
 * - Chỉ có ngày: 00:00 ngày hôm sau.
 * - Có giờ: đúng giờ đó.
 * - Không có hạn: null.
 */
export function taskDeadline(task: Pick<Task, "dueDate" | "dueTime">): Date | null {
  if (!task.dueDate) return null;
  if (task.dueTime === null || task.dueTime === undefined) {
    return vietnamTime(task.dueDate, 1, 0);
  }
  if (!Number.isFinite(task.dueTime) || task.dueTime < 0 || task.dueTime >= 1440) return null;
  return vietnamTime(task.dueDate, 0, task.dueTime);
}

/**
 * Event cả ngày: 00:00 ngày diễn ra.
 * Event có giờ: đúng giờ bắt đầu.
 * Dữ liệu không hợp lệ: null.
 */
export function eventStartTime(event: Pick<CalEvent, "date" | "allDay" | "start">): Date | null {
  const minutes = event.allDay ? 0 : event.start;
  if (!Number.isFinite(minutes) || minutes < 0 || minutes >= 1440) return null;
  return vietnamTime(event.date, 0, minutes);
}

export function formatSpan(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return hours > 0 ? `${days} ngày ${hours} giờ` : `${days} ngày`;
  if (hours > 0) return minutes > 0 ? `${hours} giờ ${minutes} phút` : `${hours} giờ`;
  if (minutes > 0) return `${minutes} phút ${pad(seconds)} giây`;
  return `${seconds} giây`;
}

export function remainingText(ms: number): string {
  return ms > 0 ? `Còn ${formatSpan(ms)}` : `Quá hạn ${formatSpan(ms)}`;
}

export type CountdownItem = {
  key: string;
  kind: "task" | "event";
  id: string;
  title: string;
  target: Date;
  calendarId?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const vietnamDateKey = (ms: number) => new Date(ms + VIETNAM_OFFSET_MS).toISOString().slice(0, 10);

/**
 * Sự kiện đưa vào Đếm ngược, không phụ thuộc khoảng lịch đang xem (FR-CDN-004):
 * sự kiện đơn giữ nguyên, mỗi chuỗi lặp chỉ lấy lần kế tiếp chưa bắt đầu (tìm trong 10 năm).
 */
export function countdownEvents(events: CalEvent[], now: number): CalEvent[] {
  const from = vietnamDateKey(now);
  const to = vietnamDateKey(now + 3653 * DAY_MS);
  return events.flatMap((event) => {
    if (!event.recurrence) return [event];
    // Danh sách khai triển đã xếp theo ngày, nên lần đầu tiên còn ở tương lai là lần kế tiếp.
    const next = expandRecurringEvents([event], from, to).find(
      (occurrence) => (eventStartTime(occurrence)?.getTime() ?? 0) > now,
    );
    return next ? [next] : [];
  });
}

/** Sự kiện đưa vào chuông: từ hôm qua tới 60 ngày sau, đủ cho mốc nhắc xa nhất (28 ngày). */
export function reminderEvents(events: CalEvent[], now: number): CalEvent[] {
  return expandRecurringEvents(events, vietnamDateKey(now - DAY_MS), vietnamDateKey(now + 60 * DAY_MS));
}

/**
 * Danh sách đếm ngược (US-02 Countdown ở Sidebar):
 * - Task cha chưa hoàn thành có hạn hợp lệ (kể cả đã quá hạn).
 * - Event có giờ bắt đầu hợp lệ và chưa bắt đầu (target > now).
 * - Sắp xếp theo thời gian gần nhất trước.
 */
export function buildCountdown(tasks: Task[], events: CalEvent[], now: number): CountdownItem[] {
  const items: CountdownItem[] = [];
  for (const task of tasks) {
    if (task.parentId || task.done) continue;
    const target = taskDeadline(task);
    if (target) {
      items.push({ key: `t-${task.id}`, kind: "task", id: task.id, title: task.title, target });
    }
  }
  for (const event of events) {
    const target = eventStartTime(event);
    if (target && target.getTime() > now) {
      items.push({
        key: `e-${event.id}`,
        kind: "event",
        id: event.id,
        title: event.title,
        target,
        calendarId: event.calendarId,
      });
    }
  }
  return items.sort((a, b) => a.target.getTime() - b.target.getTime());
}

/** Mốc nhắc hiển thị khi app đang mở; không tạo Web Notification hay email. */
export function buildReminderItems(tasks: Task[], events: CalEvent[], now: number): CountdownItem[] {
  const items: CountdownItem[] = [];
  for (const task of tasks) {
    if (task.parentId || task.done || !task.dueDate) continue;
    const deadline = taskDeadline(task);
    if (!deadline) continue;
    const target = task.dueTime === null || task.dueTime === undefined
      ? new Date(deadline.getTime() - 15 * 60 * 60 * 1000)
      : deadline;
    items.push({ key: `task-reminder-${task.id}`, kind: "task", id: task.id, title: task.title, target });
  }
  for (const event of events) {
    const start = eventStartTime(event);
    if (!start || !event.reminders?.length) continue;
    for (const [index, minutes] of event.reminders.entries()) {
      items.push({
        key: `event-reminder-${event.id}-${index}`,
        kind: "event",
        id: event.id,
        title: event.title,
        target: new Date(start.getTime() - minutes * 60_000),
        calendarId: event.calendarId,
      });
    }
  }
  return items
    .filter((item) => item.target.getTime() >= now - 24 * 60 * 60 * 1000)
    .sort((a, b) => a.target.getTime() - b.target.getTime())
    .slice(0, 20);
}

/**
 * Đồng hồ đếm ngược đầy đủ đến từng giây, cập nhật real-time:
 * - từ 1 ngày trở lên: "2 ngày 03:12:45"
 * - dưới 1 ngày: "03:12:45"
 */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000);
  const days = Math.floor(total / 86400);
  const clock = `${pad(Math.floor((total % 86400) / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return days > 0 ? `${days} ngày ${clock}` : clock;
}

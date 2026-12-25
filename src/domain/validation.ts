type RecurrenceRule = {
  freq: "none" | "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  endType: "never" | "date" | "count";
  endDate?: string;
  count?: number;
  byday?: string[];
};

type CalendarValidationInput = { name: string; tone: string };
type EventValidationInput = {
  title: string;
  date: string;
  endDate?: string;
  allDay: boolean;
  start: number;
  end: number;
  calendarId: string;
  reminders?: number[];
  recurrence?: RecurrenceRule;
};
type TaskValidationInput = { title: string; parentId: string | null; dueDate: string | null; dueTime: number | null };
type ActivityValidationInput = {
  title: string;
  type: "point" | "range";
  date: string;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
};

export function isDateKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
}

export function isMinute(value: number, allowEnd = false): boolean {
  return Number.isInteger(value) && value >= 0 && value <= (allowEnd ? 1440 : 1439);
}

function recurrenceErrors(rule: RecurrenceRule | undefined, startDate: string): string[] {
  if (!rule || rule.freq === "none") return [];
  const errors: string[] = [];
  if (!Number.isInteger(rule.interval) || rule.interval < 1) errors.push("Khoảng lặp phải là số nguyên dương.");
  if (rule.endType === "date" && (!rule.endDate || !isDateKey(rule.endDate) || rule.endDate < startDate)) {
    errors.push("Ngày kết thúc lặp không hợp lệ.");
  }
  if (rule.endType === "count" && (!Number.isInteger(rule.count) || (rule.count ?? 0) < 1 || (rule.count ?? 0) > 730)) {
    errors.push("Số lần lặp phải từ 1 đến 730.");
  }
  if (rule.freq === "weekly" && (!rule.byday || rule.byday.length === 0)) errors.push("Lặp theo tuần cần ít nhất một thứ.");
  return errors;
}

export function validateCalendar(calendar: CalendarValidationInput): string[] {
  const errors: string[] = [];
  if (!calendar.name.trim()) errors.push("Calendar cần có tên.");
  if (!calendar.tone) errors.push("Calendar cần có màu.");
  return errors;
}

export function validateEvent(event: EventValidationInput): string[] {
  const errors: string[] = [];
  if (!event.title.trim()) errors.push("Event cần có tiêu đề.");
  if (!isDateKey(event.date)) errors.push("Ngày Event không hợp lệ.");
  const endDate = event.endDate ?? event.date;
  if (!isDateKey(endDate) || endDate < event.date) errors.push("Ngày kết thúc Event không hợp lệ.");
  if (!event.calendarId) errors.push("Event cần thuộc một Calendar.");
  if (!event.allDay && (!isMinute(event.start) || !isMinute(event.end, true) || (endDate === event.date && event.end < event.start))) {
    errors.push("Khoảng giờ Event không hợp lệ.");
  }
  const reminders = event.reminders ?? [];
  if (reminders.length > 5) errors.push("Tối đa 5 mốc nhắc cho một Event.");
  if (reminders.some((minute) => !Number.isInteger(minute) || minute < 0 || minute > 40320)) errors.push("Mốc nhắc phải từ 0 đến 40320 phút.");
  errors.push(...recurrenceErrors(event.recurrence, event.date));
  return errors;
}

export function validateTask(task: TaskValidationInput): string[] {
  const errors: string[] = [];
  if (!task.title.trim()) errors.push("Task cần có tiêu đề.");
  if (task.dueDate !== null && !isDateKey(task.dueDate)) errors.push("Ngày hạn Task không hợp lệ.");
  if (task.dueTime !== null && !isMinute(task.dueTime)) errors.push("Giờ hạn Task không hợp lệ.");
  if (task.parentId === undefined) errors.push("Task cần xác định quan hệ cha/con.");
  return errors;
}

export function validateActivity(activity: ActivityValidationInput): string[] {
  const errors: string[] = [];
  if (!activity.title.trim()) errors.push("Hoạt động cần có tên.");
  if (!isDateKey(activity.date)) errors.push("Ngày hoạt động không hợp lệ.");
  if (activity.type === "range" && !activity.startTime) errors.push("Hoạt động khoảng thời gian cần giờ bắt đầu.");
  if (activity.startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity.startTime)) errors.push("Giờ bắt đầu không hợp lệ.");
  if (activity.endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity.endTime)) errors.push("Giờ kết thúc không hợp lệ.");
  if (activity.endDate && (!isDateKey(activity.endDate) || activity.endDate < activity.date)) errors.push("Ngày kết thúc hoạt động không hợp lệ.");
  if (activity.startTime && activity.endTime && (activity.endDate ?? activity.date) === activity.date && activity.endTime < activity.startTime) {
    errors.push("Giờ kết thúc hoạt động không thể trước giờ bắt đầu.");
  }
  return errors;
}

export function assertValid(errors: string[]): void {
  if (errors.length > 0) throw new Error(errors[0]);
}

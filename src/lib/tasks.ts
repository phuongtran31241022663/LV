import type { Tone } from "./calendars";
import { taskDeadline } from "./countdown";

export type TaskStatus = "incomplete" | "overdue" | "completed";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  /** null = Task cha; string = id Task cha (chỉ 1 cấp, không có Task cháu). */
  parentId: string | null;
  dueDate: string | null;
  dueTime: number | null;
  important: boolean;
  urgent: boolean;
  note: string;
  color?: Tone;
  createdAt: number;
  updatedAt?: number;
  completedAt?: number | null;
  /** Tài khoản Google liên kết; null = chỉ lưu cục bộ. */
  googleAccountEmail?: string | null;
  googleTaskListId?: string | null;
  googleTaskId?: string | null;
  googleEtag?: string | null;
  googleUpdatedAt?: number | null;
};

export type TaskInput = {
  id?: string;
  title: string;
  dueDate: string | null;
  dueTime: number | null;
  important: boolean;
  urgent: boolean;
  note: string;
  color?: Tone;
  completedAt?: number | null;
  googleAccountEmail?: string | null;
};

export type TaskView = "list" | "matrix";

export const TASK_VIEWS: { id: TaskView; label: string }[] = [
  { id: "list", label: "Danh sách" },
  { id: "matrix", label: "Ma trận Eisenhower" },
];

export type QuadrantId = "q1" | "q2" | "q3" | "q4";

export const QUADRANTS: {
  id: QuadrantId;
  title: string;
  subtitle: string;
  areaClass: string;
  badgeClass: string;
  important: boolean;
  urgent: boolean;
}[] = [
  {
    id: "q1",
    title: "Quan trọng & Khẩn cấp",
    subtitle: "Làm ngay",
    areaClass: "bg-area-peach",
    badgeClass: "bg-cal-coral-soft text-cal-coral",
    important: true,
    urgent: true,
  },
  {
    id: "q2",
    title: "Quan trọng & Không khẩn cấp",
    subtitle: "Lên kế hoạch",
    areaClass: "bg-area-sky",
    badgeClass: "bg-cal-blue-soft text-cal-blue",
    important: true,
    urgent: false,
  },
  {
    id: "q3",
    title: "Không quan trọng & Khẩn cấp",
    subtitle: "Xử lý nhanh",
    areaClass: "bg-area-butter",
    badgeClass: "bg-cal-amber-soft text-cal-amber",
    important: false,
    urgent: true,
  },
  {
    id: "q4",
    title: "Không quan trọng & Không khẩn cấp",
    subtitle: "Để sau / Loại bỏ",
    areaClass: "bg-area-mint",
    badgeClass: "bg-cal-green-soft text-cal-green",
    important: false,
    urgent: false,
  },
];

export function getTaskQuadrant(task: Pick<Task, "important" | "urgent">): QuadrantId {
  if (task.important && task.urgent) return "q1";
  if (task.important && !task.urgent) return "q2";
  if (!task.important && task.urgent) return "q3";
  return "q4";
}

export function getTaskStatus(task: Pick<Task, "done" | "dueDate" | "dueTime">, now: number): TaskStatus {
  if (task.done) return "completed";
  const deadline = taskDeadline(task);
  if (deadline) {
    // Task chỉ ngày hết hạn từ 00:00 ngày kế tiếp; Task có giờ chỉ quá hạn
    // khi thời điểm hiện tại đã lớn hơn đúng giờ hạn.
    const overdue = task.dueTime === null || task.dueTime === undefined
      ? deadline.getTime() <= now
      : deadline.getTime() < now;
    if (overdue) return "overdue";
  }
  return "incomplete";
}

export function subtaskProgress(subtasks: Task[]): { done: number; total: number; percent: number } {
  const total = subtasks.length;
  if (total === 0) return { done: 0, total: 0, percent: 0 };
  const done = subtasks.filter((s) => s.done).length;
  return { done, total, percent: Math.round((done / total) * 100) };
}

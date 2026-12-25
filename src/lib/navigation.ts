import {
  Activity,
  Calendar as CalendarIcon,
  CheckSquare,
  Timer,
} from "lucide-react";
import type { AppSection } from "../components/TopHeader";

export type PrimaryNavSection = "calendar" | "tasks" | "countdown" | "activity";

export type PrimaryNavItem = {
  id: PrimaryNavSection;
  label: string;
  icon: typeof CalendarIcon;
  active: string;
  badge: string;
};

/**
 * Nguồn chuẩn duy nhất cho các mục điều hướng chính.
 * Cả Sidebar (desktop/drawer) và MobileFloatingNav (mobile) cùng đọc mảng này
 * để thêm/bớt/sắp xếp mục không bao giờ bị lệch.
 */
export const PRIMARY_NAV: readonly PrimaryNavItem[] = [
  { id: "calendar", label: "Lịch", icon: CalendarIcon, active: "bg-cal-blue-soft text-cal-blue", badge: "bg-cal-blue text-on-action" },
  { id: "tasks", label: "Công việc", icon: CheckSquare, active: "bg-cal-green-soft text-cal-green", badge: "bg-cal-green text-on-action" },
  { id: "countdown", label: "Đếm ngược", icon: Timer, active: "bg-cal-amber-soft text-cal-amber", badge: "bg-cal-amber text-on-action" },
  { id: "activity", label: "Hoạt động", icon: Activity, active: "bg-cal-pink-soft text-cal-pink", badge: "bg-cal-pink text-on-action" },
];

export type NavBadges = Partial<Record<AppSection, number>>;

export function isPrimaryNavSection(section: AppSection): section is PrimaryNavSection {
  return PRIMARY_NAV.some((item) => item.id === section);
}

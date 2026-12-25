export type Tone = "blue" | "green" | "coral" | "amber" | "pink" | "teal";

export type CalendarGroup = {
  id: string;
  name: string;
  tone: Tone;
  description?: string;
  accountEmail?: string;
  /** ID Calendar bên Google, chỉ có khi Calendar đã liên kết. */
  googleCalendarId?: string | null;
  /** Mặc định thông báo (phút) cho Event mới trong lịch này. */
  defaultReminders?: number[];
  /** Ẩn lịch khỏi lưới (server: is_visible = 0). */
  hidden?: boolean;
  createdAt?: number;
  updatedAt?: number;
};

export type RecurrenceFreq = "none" | "daily" | "weekly" | "monthly" | "yearly";

/** Quy tắc lặp (đã đọc từ/ghi ra RRULE trong `src/lib/rrule.ts`). */
export type RecurrenceRule = {
  freq: RecurrenceFreq;
  interval: number;
  endType: "never" | "date" | "count";
  /** YYYY-MM-DD, dùng khi endType = "date" (UNTIL). */
  endDate?: string;
  /** Dùng khi endType = "count" (COUNT), 1..730. */
  count?: number;
  /** Các thứ trong tuần cho freq = weekly: MO..SU. */
  byday?: string[];
  /** Tháng lặp theo ngày mấy (dom) hay theo thứ n trong tháng (nth). */
  monthMode?: "dom" | "nth";
  /** Thứ n trong tháng, -1 = cuối tháng (dùng khi monthMode = nth). */
  nth?: number;
  /** Ngoại lệ/ ngày thêm theo RFC 5545, lưu dạng YYYY-MM-DD. */
  rdates?: string[];
  exdates?: string[];
};


export type CalEvent = {
  id: string;
  title: string;
  /** YYYY-MM-DD (ngày bắt đầu) */
  date: string;
  /** YYYY-MM-DD, ngày kết thúc (bao gồm ngày cuối). Null/thiếu = cùng ngày date. */
  endDate?: string;
  allDay: boolean;
  /** Phút từ 00:00 (0..1439) */
  start: number;
  /** Phút từ 00:00 (0..1440) */
  end: number;
  calendarId: string;
  note: string;
  location?: string;
  busy?: "busy" | "free";
  /** Số phút nhắc trước (tối đa 5 mốc, 0..40320) */
  reminders?: number[];
  /** Quy tắc lặp; thiếu hoặc freq = none thì không lặp. */
  recurrence?: RecurrenceRule;
  /** ID dòng chủ khi đây là một lần xuất hiện được khai triển để hiển thị. */
  occurrenceOf?: string;
  createdAt?: number;
  updatedAt?: number;
  /** ID Event bên Google, chỉ có khi Event đã đồng bộ. */
  googleEventId?: string | null;
  googleCalendarId?: string | null;
  googleEtag?: string | null;
  googleUpdatedAt?: number | null;
  /** Xem `EventEntity.deletedWithCalendarAt`. */
  deletedWithCalendarAt?: number | null;
};

export const TONE_STYLES: Record<
  Tone,
  { bg: string; text: string; bar: string; dot: string; label: string }
> = {
  blue: {
    bg: "bg-cal-blue-soft",
    text: "text-cal-blue",
    bar: "border border-cal-blue/40 border-l-[3px] border-l-cal-blue",
    dot: "bg-cal-blue",
    label: "Xanh dương",
  },
  green: {
    bg: "bg-cal-green-soft",
    text: "text-cal-green",
    bar: "border border-cal-green/40 border-l-[3px] border-l-cal-green",
    dot: "bg-cal-green",
    label: "Xanh lá",
  },
  coral: {
    bg: "bg-cal-coral-soft",
    text: "text-cal-coral",
    bar: "border border-cal-coral/40 border-l-[3px] border-l-cal-coral",
    dot: "bg-cal-coral",
    label: "Cam san hô",
  },
  amber: {
    bg: "bg-cal-amber-soft",
    text: "text-cal-amber",
    bar: "border border-cal-amber/40 border-l-[3px] border-l-cal-amber",
    dot: "bg-cal-amber",
    label: "Vàng hổ phách",
  },
  pink: {
    bg: "bg-cal-pink-soft",
    text: "text-cal-pink",
    bar: "border border-cal-pink/40 border-l-[3px] border-l-cal-pink",
    dot: "bg-cal-pink",
    label: "Hồng",
  },
  teal: {
    bg: "bg-cal-teal-soft",
    text: "text-cal-teal",
    bar: "border border-cal-teal/40 border-l-[3px] border-l-cal-teal",
    dot: "bg-cal-teal",
    label: "Xanh ngọc",
  },
};

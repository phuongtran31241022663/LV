---
version: alpha
name: LichViet Notion Edition
description: >-
  Hệ thống thiết kế Lịch Việt v2 lấy nền tảng bảng màu trung tính ấm và pastel của Notion
  ({colors.canvas}, {colors.surface}, {colors.primary}, {colors.card-tint-sky}, {colors.card-tint-mint},
  {colors.card-tint-peach}, {colors.card-tint-lavender}), kết hợp ưu tiên từ thư mục my/:
  font Be Vietnam Pro xuyên suốt giao diện, bo góc chuẩn 8px,
  lưới 8-point grid và hỗ trợ đầy đủ 3 chế độ Light / Dark / System.

colors:
  primary: "#5645d4"
  primary-pressed: "#4534b3"
  on-primary: "#ffffff"
  canvas: "#ffffff"
  surface: "#f6f5f4"
  surface-soft: "#fafaf9"
  hairline: "#e5e3df"
  hairline-strong: "#c8c4be"
  hairline-control: "#8a867f"
  ink: "#37352f"
  ink-muted: "#5d5b54"
  ink-subtle: "#66645f"
  ink-hover: "#1a1a1a"
  on-ink: "#ffffff"
  danger: "#c92a2a"
  blue: "#005bb5"
  green: "#0f7324"
  coral: "#b53d00"
  amber: "#8a5a00"
  pink: "#a02e6d"
  teal: "#1b7a77"
  blue-soft: "#dcecfa"
  green-soft: "#d9f3e1"
  coral-soft: "#ffe8d4"
  amber-soft: "#fef7d6"
  pink-soft: "#fde0ec"
  teal-soft: "#e0f5f4"
  zone-sky: "#edf5fd"
  zone-mint: "#ecf9f0"
  zone-peach: "#fff3e8"
  zone-butter: "#fefbec"
  dark-canvas: "#191919"
  dark-surface: "#222222"
  dark-hairline: "#333333"
  dark-hairline-strong: "#474747"
  dark-hairline-control: "#7a7a7a"
  dark-surface-soft: "#292929"
  dark-ink: "#ecebe8"
  dark-ink-muted: "#b5b3ad"
  dark-ink-subtle: "#9a9892"
  dark-primary: "#9187fa"
  dark-ink-hover: "#9388f8"
  dark-on-ink: "#111113"
  dark-danger: "#ff6b6b"
  dark-blue: "#5aa9ff"
  dark-green: "#4cd468"
  dark-coral: "#ff9248"
  dark-amber: "#f5d75e"
  dark-pink: "#ff85d0"
  dark-teal: "#4fd1cc"
  dark-blue-soft: "#17293d"
  dark-green-soft: "#152b1c"
  dark-coral-soft: "#331e12"
  dark-amber-soft: "#2e2712"
  dark-pink-soft: "#331828"
  dark-teal-soft: "#142c2b"
  dark-zone-sky: "#14202e"
  dark-zone-mint: "#132218"
  dark-zone-peach: "#291a12"
  dark-zone-butter: "#262112"

typography:
  heading-1:
    fontFamily: Be Vietnam Pro
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.3px
  heading-2:
    fontFamily: Be Vietnam Pro
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.25
  heading-3:
    fontFamily: Be Vietnam Pro
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
  body-base:
    fontFamily: Be Vietnam Pro
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.5
  ui-sm:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  ui-sm-medium:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.45
  caption:
    fontFamily: Be Vietnam Pro
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.35

spacing:
  unit: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px

rounded:
  none: 0px
  sm: 4px
  md: 8px
  full: 9999px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.ui-sm-medium}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
    typography: "{typography.ui-sm-medium}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm-medium}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
    typography: "{typography.ui-sm-medium}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  card-surface:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-base}"
    rounded: "{rounded.md}"
    padding: "16px"
  sidebar-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.none}"
    padding: "16px"
  input-field:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  chip-blue:
    backgroundColor: "{colors.blue-soft}"
    textColor: "{colors.blue}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-green:
    backgroundColor: "{colors.green-soft}"
    textColor: "{colors.green}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-coral:
    backgroundColor: "{colors.coral-soft}"
    textColor: "{colors.coral}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-amber:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.amber}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-pink:
    backgroundColor: "{colors.pink-soft}"
    textColor: "{colors.pink}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-teal:
    backgroundColor: "{colors.teal-soft}"
    textColor: "{colors.teal}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  eisenhower-q1:
    backgroundColor: "{colors.zone-peach}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.md}"
    padding: "16px"
  eisenhower-q2:
    backgroundColor: "{colors.zone-sky}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.md}"
    padding: "16px"
  eisenhower-q3:
    backgroundColor: "{colors.zone-butter}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.md}"
    padding: "16px"
  eisenhower-q4:
    backgroundColor: "{colors.zone-mint}"
    textColor: "{colors.ink}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.md}"
    padding: "16px"
  dark-surface-card:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-ink}"
    typography: "{typography.body-base}"
    rounded: "{rounded.md}"
    padding: "16px"
  dark-button-primary:
    backgroundColor: "{colors.dark-primary}"
    textColor: "{colors.dark-on-ink}"
    typography: "{typography.ui-sm-medium}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
---

> **Cập nhật:** 19/12/2026

# Lịch Việt — Design System (Notion Palette + `my/` Rules)

## 1. Nguyên tắc ưu tiên
- **Nguồn chuẩn giao diện:** Thư mục `my/` (`my_ui_notes.txt`, `my_decision.txt`) được ưu tiên tuyệt đối khi có khác biệt với `DESIGN.md` gốc của Notion.
- **Màu sắc:** Sử dụng hệ màu trung tính ấm + pastel của Notion (`#ffffff`, `#f6f5f4`, `#e5e3df`, `#37352f`, `#5645d4`, `#0075de`, `#1aae39`, `#dd5b00`) cho chế độ sáng và cặp biến `dark-*` tương ứng cho chế độ tối.
- **Typography:** `Be Vietnam Pro` xuyên suốt giao diện; dùng `tabular-nums` cho trục giờ và số liệu đếm ngược.
- **Lưới & Bo góc:** Hệ lưới `8pt` (`4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px`), bo góc chuẩn `8px`, thời gian chuyển động `250ms`.
- **Ngôn ngữ & Múi giờ:** Tiếng Việt mặc định, định dạng `dd/MM/yyyy`, 24 giờ, bắt đầu tuần Thứ Hai, múi giờ cố định `Asia/Ho_Chi_Minh` (không hiển thị nhãn thừa như `GMT+7`).
- **Viền điều khiển (WCAG 1.4.11):** `hairline-control` / `dark-hairline-control` đạt `>= 3:1` so với nền canvas, surface và surface-soft; dùng cho viền ô nhập, select, textarea và nút viền mảnh. `hairline` / `hairline-strong` chỉ dùng cho đường chia và viền trang trí của thẻ.
- **Vùng chạm (WCAG 2.5.8):** nút chỉ có biểu tượng dùng lớp `icon-btn` (`32 px`, `44 px` khi `pointer: coarse`); control chính trên thiết bị cảm ứng cao `44 px`.

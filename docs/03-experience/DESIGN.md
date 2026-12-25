---
version: alpha
name: LichViet Notion Edition
description: >-
  Hệ thống thiết kế Lịch Việt v2 lấy nền tảng bảng màu trung tính ấm và pastel của Notion
  ({colors.canvas}, {colors.surface}, {colors.primary}, {colors.card-tint-sky}, {colors.card-tint-mint},
  {colors.card-tint-peach}, {colors.card-tint-lavender}), kết hợp ưu tiên từ thư mục my/:
  font Cormorant Garamond (16px gốc) cùng Inter cho số liệu dày đặc, bo góc chuẩn 8px,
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
  ink: "#37352f"
  ink-muted: "#5d5b54"
  ink-subtle: "#787671"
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
  dark-ink: "#ecebe8"
  dark-ink-muted: "#b5b3ad"
  dark-ink-subtle: "#8d8b85"
  dark-primary: "#7b6ef6"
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
    fontFamily: Cormorant Garamond
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.3px
  heading-2:
    fontFamily: Cormorant Garamond
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.25
  heading-3:
    fontFamily: Cormorant Garamond
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
  body-base:
    fontFamily: Cormorant Garamond
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.5
  ui-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  ui-sm-medium:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.45
  caption:
    fontFamily: Inter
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

# Lịch Việt — Design System

> **Cập nhật:** 17/12/2026 · **Liên quan:** [Experience](Experience.md) · [Techstack](../04-architecture/Techstack.md)

**Mục lục**
<!-- toc -->
- [1. Nguyên tắc](#1-nguyên-tắc)
- [2. Quy trình token](#2-quy-trình-token)
- [3. Màu](#3-màu)
- [4. Chữ](#4-chữ)
- [5. Khoảng cách, bo góc, chuyển động](#5-khoảng-cách-bo-góc-chuyển-động)
- [6. Thành phần](#6-thành-phần)
- [7. Nên và không nên](#7-nên-và-không-nên)
- [Tài liệu tham khảo](#tài-liệu-tham-khảo)
<!-- /toc -->

Phần YAML ở đầu file là **nguồn duy nhất** của màu, chữ, khoảng cách, bo góc. Phần dưới là hướng dẫn dùng. Trải nghiệm và luồng: [Experience.md](Experience.md).

## 1. Nguyên tắc
- Ghi chú giao diện của chủ dự án (`_archive/my/`) được ưu tiên hơn bản Notion gốc khi khác nhau.
- Màu: trung tính ấm + pastel kiểu Notion; có cặp biến `dark-*` cho chế độ tối.
- Chữ: `Cormorant Garamond` cho tiêu đề và nội dung chính; `Inter` (`tabular-nums`) cho trục giờ, đếm ngược, nhãn dày đặc. Dự phòng `Be Vietnam Pro`.
- Lưới 8pt, bo góc **8px**, chuyển động **250ms**.
- Tiếng Việt, `dd/MM/yyyy`, 24 giờ, tuần bắt đầu Thứ Hai, múi giờ `Asia/Ho_Chi_Minh`, không nhãn thừa như `GMT+7`.

## 2. Quy trình token

```
DESIGN.md (YAML) ──npm run tokens──▶ src/styles/tokens.css  (sinh tự động, KHÔNG sửa tay)
src/styles/theme.css  (lớp ngữ nghĩa --c-*, html[data-theme]) ──▶ Tailwind: bg-app, bg-panel, text-fg, bg-action, cal-*
```

- Đổi giá trị màu/chữ/khoảng cách: sửa YAML → `npm run tokens` → `npm run design:lint`.
- Đổi cách **dùng** màu: sửa `theme.css`.
- `design:lint` cho 0 lỗi, 28 cảnh báo `orphaned-tokens` (token chưa được khối `components:` nhắc tới); không chặn build.

## 3. Màu

Component chỉ dùng tên ngữ nghĩa, không dùng mã hex.

| Tiện ích | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `bg-app` | #ffffff | #191919 | Nền ứng dụng |
| `bg-panel` | #f6f5f4 | #222222 | Sidebar, panel, thẻ phụ |
| `bg-panel-soft` | #fafaf9 | #292929 | Ô nhập |
| `border-line` | #e5e3df | #333333 | Đường kẻ |
| `text-fg` | #37352f | #ecebe8 | Chữ chính |
| `text-fg-muted` | #5d5b54 | #b5b3ad | Chữ phụ |
| `text-fg-subtle` | #787671 | #8d8b85 | Chú thích, placeholder |
| `bg-action` | #5645d4 | #7b6ef6 | Nút chính, focus |
| `text-alert` | #c92a2a | #ff6b6b | Lỗi, xóa, quá hạn |

**Sáu tông** cho Calendar và Task (đậm → nhạt, chế độ sáng): blue #005bb5 → #dcecfa · green #0f7324 → #d9f3e1 · coral #b53d00 → #ffe8d4 · amber #8a5a00 → #fef7d6 · pink #a02e6d → #fde0ec · teal #1b7a77 → #e0f5f4. Bản tối nằm trong YAML.

**Bốn vùng Eisenhower:** sky, mint, peach, butter (nền nhẹ cho 4 ô ma trận).

**Tương phản (WCAG AA ≥ 4,5:1, tính từ token):** hầu hết cặp chữ/nền đạt. Lưu ý `fg-subtle` trên `bg-panel` chỉ 4,17:1 — chỉ dùng `fg-subtle` trên `bg-app`. Cặp teal / teal-soft 4,52:1 sát ngưỡng.

## 4. Chữ

| Token | Họ chữ | Cỡ | Dùng cho |
|---|---|---:|---|
| heading-1 | Cormorant Garamond 700 | 28 | Tiêu đề màn hình, ngày |
| heading-2 | Cormorant Garamond 600 | 22 | Tiêu đề khu vực |
| heading-3 | Cormorant Garamond 600 | 18 | Thẻ, hộp thoại |
| body-base | Cormorant Garamond 500 | 16 | Nội dung |
| ui-sm | Inter 400/500 | 14 | Nút, ô nhập |
| caption | Inter 500 | 12 | Chip, nhãn giờ |

## 5. Khoảng cách, bo góc, chuyển động
- Lưới 8pt: 4 · 8 · 16 · 24 · 32 · 48 · 64 (và 12 cho chi tiết nhỏ).
- Bo góc: 4 (chi tiết nhỏ) · **8 (chuẩn)** · full (chấm, badge). Ngoại lệ: FAB 16.
- Chuyển động 250 ms, `cubic-bezier(0.22, 1, 0.36, 1)`; tắt khi `prefers-reduced-motion`.
- Focus: viền 2 px màu `action`. Thanh cuộn của thành phần con bị ẩn.

## 6. Thành phần

| Thành phần | Nền | Chữ | Đệm |
|---|---|---|---|
| Nút chính | action | on-action | 8 × 16 |
| Nút phụ | panel | fg | 8 × 16 |
| Nút nguy hiểm | alert | on-action | 8 × 16 |
| Card | app | fg | 16 |
| Ô nhập | panel-soft | fg | 8 × 12 |
| Chip theo tông | tông nhạt | tông đậm | 4 × 8 |

Tất cả bo 8 px.

## 7. Nên và không nên
**Nên:** dùng tên ngữ nghĩa để tự đổi theo chủ đề; mã hóa tông kèm chữ/biểu tượng (không chỉ dựa vào màu); một điểm nhấn mỗi vùng.
**Không nên:** sửa tay `tokens.css`; dùng mã hex trong component; thêm nhãn thừa; đổi bo góc khác 8 px khi không có lý do.

## Tài liệu tham khảo

- R9 — WCAG 2.2 — SC 1.4.3 Contrast (Minimum)

Đường dẫn đầy đủ: [Techstack — Tài liệu tham khảo](../04-architecture/Techstack.md#tài-liệu-tham-khảo).

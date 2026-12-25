import { expect, test } from "@playwright/test";
import { createEvent, reopen, setup, storedEvents } from "./helpers";

test("FR-CAL-005/006: ẩn lịch ở Sidebar thì sự kiện ẩn, hiện lại thì còn nguyên", async ({ page }) => {
  await setup(page);
  await createEvent(page, "Hop nhom");
  const onGrid = page.locator("#main").getByText("Hop nhom");
  const toggle = page.getByRole("checkbox", { name: "Chưa phân loại" });
  await expect(onGrid.first()).toBeVisible();

  await toggle.uncheck();
  await expect(onGrid).toHaveCount(0);
  await reopen(page);
  await expect(toggle).not.toBeChecked();
  await expect(onGrid).toHaveCount(0);

  await toggle.check();
  await expect(onGrid.first()).toBeVisible();
});

test("FR-EVT-007: sự kiện có giờ mới được nhắc trước 10 phút", async ({ page }) => {
  await setup(page);
  await createEvent(page, "Co nhac");
  await expect.poll(async () => (await storedEvents(page))[0]?.reminders).toEqual([10]);
});

test("FR-DSP-008: mở lại app đúng chế độ xem mặc định đã chọn", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: "Cài đặt", exact: true }).click();
  await page.locator("#main select").filter({ has: page.locator('option[value="schedule"]') }).selectOption("year");
  await reopen(page);
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("button", { name: /^Lịch/ }).click();
  await expect(page.getByRole("tab", { name: "Năm", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("FR-REM-008: sự kiện cả ngày mới được nhắc 09:00 ngày hôm trước", async ({ page }) => {
  await setup(page);
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill("Ca ngay");
  await dialog.getByLabel("Cả ngày", { exact: true }).check();
  await expect(dialog.getByLabel("Thông báo 1", { exact: true }).locator("option:checked")).toHaveText("1 ngày trước lúc 09:00");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await storedEvents(page))[0]?.reminders).toEqual([900]);
});

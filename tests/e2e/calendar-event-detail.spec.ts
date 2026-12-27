import { expect, test } from "@playwright/test";
import { setup } from "./helpers";

test.use({ viewport: { width: 393, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

test("mở chi tiết sự kiện khi bấm mục trong lịch phẳng trên màn hình hẹp", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await setup(page);
  await page.getByRole("button", { name: "Tạo sự kiện", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill("Sự kiện cần xem chi tiết");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();

  await page.setViewportSize({ width: 393, height: 844 });
  for (const view of ["Ngày", "Tuần", "Tháng", "Lịch trình"]) {
    await page.getByRole("tab", { name: view, exact: true }).click();
    const event = page.locator("#main").getByRole("button", { name: /Sự kiện cần xem chi tiết/ }).first();
    await expect(event).toBeVisible();
    await event.scrollIntoViewIfNeeded();
    const box = await event.boundingBox();
    if (!box) throw new Error("Sự kiện không có vùng tương tác hiển thị.");
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole("button", { name: "Chỉnh sửa", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Đóng chi tiết" }).click();
  }
});

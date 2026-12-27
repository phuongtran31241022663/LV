import { expect, test } from "@playwright/test";
import { setup } from "./helpers";

test.use({ viewport: { width: 1366, height: 800 } });

test("phím mũi tên đổi ngày, chevron đổi ngày, bấm mục mở chi tiết", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: "Tạo sự kiện", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill("Họp nhóm");
  await page.keyboard.press("ArrowLeft"); // trong ô nhập: không đổi ngày
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Hiện chi tiết ngày" }).click();
  const panel = page.getByRole("complementary", { name: "Chi tiết", exact: true });
  await expect(panel).toContainText("22/12/2026");
  await page.getByRole("tab", { name: "Tuần", exact: true }).click();

  for (const [key, date] of [["ArrowRight", "23/12"], ["ArrowDown", "30/12"], ["ArrowUp", "23/12"], ["ArrowLeft", "22/12"]]) {
    await page.keyboard.press(key);
    await expect(panel).toContainText(`${date}/2026`);
    await expect(page.locator("th.wt-selected")).toContainText(date);
  }

  await panel.getByRole("button", { name: "Ngày sau" }).click();
  await expect(panel).toContainText("23/12/2026");
  await panel.getByRole("button", { name: "Ngày trước" }).click();
  await panel.getByRole("button", { name: /Họp nhóm/ }).click();
  await expect(panel.getByRole("button", { name: "Chỉnh sửa" })).toBeVisible();
  await panel.getByRole("button", { name: "Quay lại chi tiết ngày" }).click();
  await page.screenshot({ path: "/tmp/panel.png" });
});

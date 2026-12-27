import { expect, test } from "@playwright/test";
import { setup } from "./helpers";

test("tiêu đề Công việc căn thống kê sang phải; Hoạt động và Đếm ngược không còn câu phụ", async ({ page }) => {
  await setup(page);
  const navigation = page.getByRole("navigation", { name: "Điều hướng chính" });
  await navigation.getByRole("button", { name: /^Công việc/ }).click();

  await page.setViewportSize({ width: 393, height: 844 });
  const heading = page.getByRole("heading", { name: "Quản lý Công việc" });
  const summary = page.getByText(/\d+ việc đang mở • \d+ quá hạn/);
  await expect(heading).toBeVisible();
  const summaryBox = await summary.boundingBox();
  expect(summaryBox).not.toBeNull();
  expect(summaryBox!.x + summaryBox!.width).toBeGreaterThanOrEqual(368);

  await page.setViewportSize({ width: 1280, height: 844 });
  await navigation.getByRole("button", { name: /^Hoạt động/ }).click();
  await expect(page.getByText("Ghi nhận theo thời điểm hoặc khoảng thời gian thực tế.", { exact: true })).toHaveCount(0);

  await navigation.getByRole("button", { name: /^Đếm ngược/ }).click();
  await expect(page.getByText("Công việc và sự kiện sắp đến hạn, cập nhật từng giây.", { exact: true })).toHaveCount(0);
});

test("lọc trạng thái dùng dropdown; Danh sách và Ma trận là segment control", async ({ page }) => {
  await setup(page);
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("button", { name: /^Công việc/ }).click();
  await page.getByRole("button", { name: "Thêm công việc", exact: true }).click();

  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill("Việc kiểm tra bộ lọc");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();

  const task = page.getByText("Việc kiểm tra bộ lọc", { exact: true });
  const filter = page.getByRole("combobox", { name: "Lọc công việc theo trạng thái" });
  await expect(task).toBeVisible();
  await filter.selectOption("overdue");
  await expect(task).toHaveCount(0);
  await filter.selectOption("incomplete");
  await expect(task).toBeVisible();

  const viewControl = page.getByRole("group", { name: "Chế độ xem công việc" });
  const list = viewControl.getByRole("button", { name: "Danh sách" });
  const matrix = viewControl.getByRole("button", { name: "Ma trận Eisenhower" });
  await expect(list).toHaveAttribute("aria-pressed", "true");
  await matrix.click();
  await expect(matrix).toHaveAttribute("aria-pressed", "true");
  await list.click();
  await expect(list).toHaveAttribute("aria-pressed", "true");
});

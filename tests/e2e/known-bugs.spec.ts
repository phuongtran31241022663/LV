import { expect, test, type Page } from "@playwright/test";
import { reopen, setup, stored, storedEvents } from "./helpers";

const goTo = (page: Page, name: RegExp) =>
  page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("button", { name }).click();

/** Tạo sự kiện qua form; `repeat` là giá trị của ô "Lặp lại". */
async function newEvent(page: Page, title: string, options: { date?: string; repeat?: string } = {}) {
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill(title);
  if (options.date) {
    await dialog.getByLabel("Ngày bắt đầu").fill(options.date);
    await dialog.getByLabel("Ngày kết thúc", { exact: true }).fill(options.date);
  }
  if (options.repeat) await dialog.getByLabel("Lặp lại").selectOption(options.repeat);
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();
}

/** Mở bảng chi tiết của lần thứ `index` trong lưới tháng rồi bấm Xóa. */
async function deleteFromDetail(page: Page, title: string, index: number) {
  await page.getByRole("tab", { name: "Tháng", exact: true }).click();
  await page.locator("#main button[draggable=true]", { hasText: title }).nth(index).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
}

const undo = (page: Page) => page.getByRole("button", { name: "Hoàn tác" }).click();
const liveTitles = async (page: Page, store: "events" | "tasks") =>
  (await stored(page, store)).filter((row) => row.deletedAt === null).map((row) => row.title);

test("lỗi 5: Hoàn tác sau khi xóa công việc", async ({ page }) => {
  await setup(page);
  await goTo(page, /^Công việc/);
  await page.getByRole("button", { name: /Tạo công việc/ }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill("Nop bai");
  await dialog.getByRole("button", { name: /^(Lưu|Tạo)/ }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Xóa công việc" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Xóa", exact: true }).click();
  await expect.poll(() => liveTitles(page, "tasks")).toEqual([]);
  await undo(page);
  await expect.poll(() => liveTitles(page, "tasks")).toEqual(["Nop bai"]);
});

test("FR-EVT-021: xóa từ bảng chi tiết được chọn phạm vi", async ({ page }) => {
  await setup(page);
  await newEvent(page, "Chuoi", { repeat: "daily" });
  await deleteFromDetail(page, "Chuoi", 2);
  const dialog = page.getByRole("dialog", { name: "Xóa sự kiện lặp" });
  for (const name of ["Chỉ lần này", "Lần này trở đi", "Toàn bộ chuỗi"]) {
    await expect(dialog.getByRole("button", { name })).toBeVisible();
  }
  await dialog.getByRole("button", { name: "Toàn bộ chuỗi" }).click();
  await expect.poll(() => liveTitles(page, "events")).toEqual([]);
});

for (const scope of ["Chỉ lần này", "Lần này trở đi"]) {
  test(`lỗi 6: Hoàn tác sau khi xóa "${scope}"`, async ({ page }) => {
    await setup(page);
    await newEvent(page, "Chuoi", { repeat: "daily" });
    const before = (await storedEvents(page))[0]!.recurrence;
    await deleteFromDetail(page, "Chuoi", 2);
    await page.getByRole("dialog").getByRole("button", { name: scope }).click();
    await expect.poll(async () => (await storedEvents(page))[0]!.recurrence).not.toEqual(before);
    await undo(page);
    await expect.poll(async () => (await storedEvents(page))[0]!.recurrence).toEqual(before);
  });
}

async function startActivity(page: Page, title: string, date: string, start: string) {
  await goTo(page, /^Hoạt động/);
  await page.getByLabel("Tên hoạt động").fill(title);
  await page.getByLabel("Ngày", { exact: true }).fill(date);
  await page.getByLabel("Giờ bắt đầu *").fill(start);
  await page.getByRole("button", { name: "Bắt đầu ghi khoảng thời gian" }).click();
  await expect(page.getByText("Đang diễn ra")).toBeVisible();
}

test("lỗi 7: kết thúc hoạt động đã qua ngày tính đủ thời lượng", async ({ page }) => {
  await setup(page); // đồng hồ cố định 10:00 ngày 22/12
  await startActivity(page, "Truc dem", "2026-12-21", "08:00");
  await page.locator("#main article").getByRole("button", { name: "Kết thúc" }).click();
  await expect(page.getByText("Đã kết thúc · 1560 phút")).toBeVisible();
  await expect.poll(async () => (await stored(page, "activities"))[0]).toMatchObject({ endDate: "2026-12-22", endTime: "10:00" });
});

test("lỗi 14: một hoạt động đang ghi cũng được hỏi khi mở lại, nhưng không hỏi ngay lúc bắt đầu", async ({ page }) => {
  await setup(page);
  await startActivity(page, "Doc sach", "2026-12-22", "09:00");
  const prompt = page.getByRole("dialog", { name: "Hoạt động đang ghi" });
  await expect(prompt).toBeHidden();
  await reopen(page);
  await expect(prompt).toBeVisible();
  await prompt.getByRole("button", { name: "Hủy" }).click(); // không tiếp tục → Cancelled (TC-ACT-008)
  await expect(prompt).toBeHidden();
  await expect.poll(async () => (await stored(page, "activities"))[0]).toMatchObject({ status: "cancelled" });
});

test("lỗi 12: Đếm ngược không phụ thuộc khoảng lịch đang xem", async ({ page }) => {
  await setup(page);
  await newEvent(page, "Thi cuoi ky", { date: "2027-03-15" });
  await newEvent(page, "Hop hang ngay", { repeat: "daily", date: "2026-12-23" });
  await goTo(page, /^Đếm ngược/);
  await expect(page.locator("#main").getByText("Thi cuoi ky")).toBeVisible();
  // Chuỗi lặp chỉ hiện lần kế tiếp.
  await expect(page.locator("#main").getByText("Hop hang ngay")).toHaveCount(1);
});

test("lỗi 13: bấm một lần lặp trong Đếm ngược mở được chi tiết", async ({ page }) => {
  await setup(page);
  await newEvent(page, "Hop hang ngay", { repeat: "daily", date: "2026-12-21" }); // lần kế tiếp không phải lần đầu chuỗi
  await goTo(page, /^Đếm ngược/);
  await page.locator("#main").getByText("Hop hang ngay").first().click();
  await expect(page.getByRole("button", { name: "Chỉnh sửa" })).toBeVisible();
});

test("FR-EVT-015: form cho biết ngày chuỗi không giới hạn dừng lại", async ({ page }) => {
  await setup(page);
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Lặp lại").selectOption("daily");
  await expect(dialog.getByText("chuỗi dừng ở ngày 20/12/2028")).toBeVisible();
  await expect(dialog.getByText("cần xác nhận lại")).toHaveCount(0);
});

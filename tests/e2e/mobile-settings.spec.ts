import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 393, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

async function openSettings(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-27T11:00:00+07:00"));
  await page.goto("/");
  const inputs = page.locator("input");
  await expect(inputs.first()).toBeVisible();
  for (let i = 0; i < (await inputs.count()); i++) await inputs.nth(i).fill("2468");
  await page.getByRole("button", { name: /Tạo PIN/ }).click();
  await expect(page.getByRole("tab", { name: "Tuần" })).toBeVisible();
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("button", { name: "Cài đặt" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cài đặt" })).toBeVisible();
}

test("Cài đặt trên điện thoại: danh sách nhóm, nút Back, vùng chạm >= 44px và không tràn ngang", async ({ page }) => {
  await openSettings(page);

  const detail = page.getByRole("region", { name: "Nội dung cài đặt" });
  await expect(detail).toBeHidden();

  // Giao diện & định dạng
  await page.getByRole("button", { name: "Giao diện & định dạng" }).click();
  await expect(detail).toBeVisible();
  await expect(detail.getByRole("heading", { name: "Giao diện & định dạng" })).toBeVisible();
  for (const label of ["Sáng", "Tối", "Hệ thống", "Đăng xuất"]) {
    const box = await detail.getByRole("button", { name: label }).boundingBox();
    expect(box?.height ?? 0, `nút ${label}`).toBeGreaterThanOrEqual(44);
  }
  const selectBox = await detail.locator("select").first().boundingBox();
  expect(selectBox?.height ?? 0, "select").toBeGreaterThanOrEqual(44);

  // Nút Back của trình duyệt/Android quay về danh sách nhóm
  await page.goBack();
  await expect(detail).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Cài đặt" })).toBeVisible();

  // Google
  await page.getByRole("button", { name: "Google" }).click();
  const connectBox = await detail.getByRole("button", { name: "Liên kết tài khoản Google" }).boundingBox();
  expect(connectBox?.height ?? 0, "Liên kết tài khoản Google").toBeGreaterThanOrEqual(44);
  await detail.getByRole("button", { name: "Cài đặt" }).click();
  await expect(detail).toBeHidden();

  // Lịch của tôi
  await page.getByRole("button", { name: "Lịch của tôi" }).click();
  const addCalBox = await detail.getByRole("button", { name: "Thêm lịch" }).boundingBox();
  expect(addCalBox?.height ?? 0, "Thêm lịch").toBeGreaterThanOrEqual(44);
  const editCalBox = await detail.getByRole("button", { name: /Sửa lịch/ }).first().boundingBox();
  expect(editCalBox?.height ?? 0, "Sửa lịch").toBeGreaterThanOrEqual(44);
  expect(editCalBox?.width ?? 0, "Sửa lịch width").toBeGreaterThanOrEqual(44);

  // Không tràn ngang ở 393px
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(393);

  // Không tràn ngang ở 320px
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goBack();
  await expect(detail).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Giao diện & định dạng" }).click();
  await expect(detail).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

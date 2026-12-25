import { expect, test } from "@playwright/test";

const PIN = "1234";

test("mở lại app và mở khóa PIN khi offline", async ({ page, context }) => {
  await page.goto("/");

  await expect(page.getByRole("button", { name: "Tạo PIN và mở ứng dụng" })).toBeVisible();
  const setupInputs = page.locator('input[type="password"]');
  await setupInputs.nth(0).fill(PIN);
  await setupInputs.nth(1).fill(PIN);
  await page.getByRole("button", { name: "Tạo PIN và mở ứng dụng" }).click();

  const mainNavigation = page.getByRole("navigation", { name: "Điều hướng chính" });
  await expect(mainNavigation).toBeVisible({ timeout: 15_000 });

  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) throw new Error("Service worker không được trình duyệt hỗ trợ.");
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Mở ứng dụng" })).toBeVisible({ timeout: 15_000 });
  await expect(page.evaluate(() => Boolean(navigator.serviceWorker.controller))).resolves.toBe(true);

  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });

  await expect(page.getByRole("button", { name: "Mở ứng dụng" })).toBeVisible({ timeout: 15_000 });
  await expect(page.evaluate(() => navigator.onLine)).resolves.toBe(false);

  const unlockInput = page.locator('input[type="password"]');
  await unlockInput.fill(PIN);
  await page.getByRole("button", { name: "Mở ứng dụng" }).click();
  await expect(mainNavigation).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("status", { name: "Mất mạng" })).toBeVisible();
});

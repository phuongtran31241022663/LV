import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 393, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

async function open(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-26T18:00:00+07:00"));
  await page.goto("/");
  const inputs = page.locator("input");
  await expect(inputs.first()).toBeVisible();
  for (let i = 0; i < (await inputs.count()); i++) await inputs.nth(i).fill("2468");
  await page.getByRole("button", { name: /Tạo PIN/ }).click();
  await expect(page.getByRole("tab", { name: "Tuần" })).toBeVisible();
}

/** Vuốt ngang bằng sự kiện cảm ứng thật của Chromium. */
async function swipe(page: Page, dx: number) {
  const cdp = await page.context().newCDPSession(page);
  const x = dx < 0 ? 330 : 70;
  const send = (type: string, px?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints: px === undefined ? [] : [{ x: px, y: 420 }],
    });
  await send("touchStart", x);
  for (let i = 1; i <= 8; i++) await send("touchMove", x + (dx * i) / 8);
  await send("touchEnd");
  await page.waitForTimeout(500);
}

const title = (page: Page) => page.getByRole("heading", { level: 1 });

for (const view of ["Ngày", "Tuần", "Tháng", "Năm", "Lịch trình"]) {
  test(`vuốt chuyển kỳ và quay về hôm nay: ${view}`, async ({ page }) => {
    await open(page);
    await page.getByRole("tab", { name: view }).click();
    const start = await title(page).innerText();
    await expect(page.getByRole("button", { name: "Về hôm nay" })).toHaveCount(0);
    await swipe(page, -250);
    await expect(title(page)).not.toHaveText(start);
    await swipe(page, 250);
    await expect(title(page)).toHaveText(start);
    await swipe(page, -250);
    await page.getByRole("button", { name: "Về hôm nay" }).click();
    await expect(title(page)).toHaveText(start);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(393);
  });
}

test("cả trang cuộn một lần, không còn nút chevron, menu và nút tạo hoạt động", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Tuần" }).click();
  await expect(page.getByRole("button", { name: "Khoảng trước" })).toHaveCount(0);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await page.mouse.wheel(0, -2000);
  await page.getByRole("button", { name: "Thêm" }).click();
  await expect(page.getByRole("button", { name: "Cài đặt" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

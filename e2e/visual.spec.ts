import { expect, test, type Page } from "@playwright/test";

const FIXED_NOW = new Date("2026-12-21T09:00:00+07:00");
const PIN = "2468";
const BASE_TIME = FIXED_NOW.getTime();
const CALENDAR_ID = "visual-calendar";
const EVENT_ID = "visual-event";
const VIEWPORTS = [
  { width: 320, mobile: true },
  { width: 375, mobile: true },
  { width: 768, mobile: true },
  { width: 1024, mobile: false },
  { width: 1440, mobile: false },
] as const;

async function seedIndexedDb(page: Page) {
  await page.evaluate(
    async ({ calendar, event, pin, baseTime }) => {
      const salt = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, [
        "deriveBits",
      ]);
      const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt, iterations: 120_000, hash: "SHA-256" },
        key,
        256,
      );
      const encodeBase64 = (bytes: Uint8Array) =>
        btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("lichviet", 2);
        request.addEventListener("success", () => resolve(request.result), { once: true });
        request.addEventListener("error", () => reject(request.error), { once: true });
      });
      const transaction = database.transaction(["calendars", "events", "settings"], "readwrite");
      transaction.objectStore("calendars").put(calendar);
      transaction.objectStore("events").put(event);
      transaction.objectStore("settings").put({
        id: "default",
        defaultView: "month",
        weekStart: 1,
        showWeekend: true,
        use24h: true,
        showTaskLayer: true,
        theme: "light",
        defaultEventReminderMin: 10,
        defaultAllDayReminderTime: "09:00",
        defaultAccountEmail: "",
        linkedAccounts: [],
        pinSalt: encodeBase64(salt),
        pinHash: encodeBase64(new Uint8Array(bits)),
        createdAt: baseTime,
        updatedAt: baseTime,
        deletedAt: null,
      });
      await new Promise<void>((resolve, reject) => {
        transaction.addEventListener("complete", () => resolve(), { once: true });
        transaction.addEventListener("error", () => reject(transaction.error), { once: true });
        transaction.addEventListener("abort", () => reject(transaction.error), { once: true });
      });
      database.close();
    },
    {
      calendar: {
        id: CALENDAR_ID,
        name: "Lịch cá nhân",
        description: "",
        tone: "blue",
        hidden: false,
        accountEmail: null,
        defaultReminders: [10],
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
        deletedAt: null,
      },
      event: {
        id: EVENT_ID,
        calendarId: CALENDAR_ID,
        title: "Sự kiện mẫu",
        date: "2026-12-21",
        endDate: "2026-12-21",
        allDay: false,
        start: 600,
        end: 660,
        note: "Dữ liệu hình ảnh cố định cho kiểm thử visual.",
        location: "Hà Nội",
        busy: "busy",
        recurrence: [],
        reminders: [10],
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
        deletedAt: null,
      },
      pin: PIN,
      baseTime: BASE_TIME,
    },
  );
}

async function prepareApp(page: Page) {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.addInitScript(() => {
    Object.assign(window, {
      google: {
        accounts: {
          oauth2: {
            initTokenClient: ({ callback }: { callback: (response: object) => void }) => ({
              requestAccessToken: () =>
                callback({
                  access_token: "visual-test-token",
                  expires_in: 3600,
                  scope: "https://www.googleapis.com/auth/drive.appdata",
                }),
            }),
            revoke: (_token: string, callback: () => void) => callback(),
          },
        },
      },
    });
  });

  await page.goto("/");
  await expect(page.getByRole("button", { name: "Tạo PIN và mở ứng dụng" })).toBeVisible();
  await seedIndexedDb(page);
  await page.reload();
  await page.getByLabel("PIN", { exact: true }).fill(PIN);
  await page.getByRole("button", { name: "Mở ứng dụng" }).click();
  await expect(page.getByRole("tab", { name: "Tháng" })).toBeVisible();
}

async function screenshot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  const screenshotOptions = {
    animations: "disabled",
    caret: "hide",
    mask: [
      page.locator('[aria-live="off"]'),
      page.locator(".animate-spin"),
      page.getByText(/^Lần cuối:/),
    ],
  } as const;
  try {
    await expect(page).toHaveScreenshot(name, {
      ...screenshotOptions,
      maxDiffPixelRatio: 0.01,
    });
  } catch (error) {
    await page.screenshot({
      path: test.info().outputPath(name.replace(/\.png$/, "-actual.png")),
      ...screenshotOptions,
    });
    throw error;
  }
}

async function openSettingsData(page: Page) {
  await page.getByRole("button", { name: "Cài đặt" }).click();
  await page.getByRole("button", { name: "Dữ liệu", exact: true }).click();
}

async function installDriveMock(page: Page, mode: "success" | "error" | "hold") {
  let releaseRequest: (() => void) | undefined;
  const heldRequest = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });
  await page.route("https://www.googleapis.com/drive/v3/files**", async (route) => {
    if (mode === "hold") await heldRequest;
    if (mode === "error") {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Mock Drive error" } }),
      });
      return;
    }
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: "visual-drive-file", name: "lichviet-sync-v1.json" }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ files: [] }) });
  });
  return () => releaseRequest?.();
}

for (const viewport of VIEWPORTS) {
  test.describe(`visual ${viewport.width}px`, () => {
    test.use({
      viewport: { width: viewport.width, height: 900 },
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
    });
    test.beforeEach(async ({ page }) => prepareApp(page));

    for (const [view, name] of [
      ["month", "month"],
      ["week", "week"],
      ["day", "day"],
    ] as const) {
      test(`calendar ${view}`, async ({ page }) => {
        await page.getByRole("tab", { name: view === "month" ? "Tháng" : view === "week" ? "Tuần" : "Ngày" }).click();
        await screenshot(page, `calendar-${name}-${viewport.width}.png`);
      });
    }

    test("event creation dialog", async ({ page }) => {
      await page.getByRole("button", { name: /^Tạo sự kiện/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await screenshot(page, `event-create-${viewport.width}.png`);
    });

    test("event edit dialog", async ({ page }) => {
      await page
        .getByRole("region", { name: "Lưới lịch tháng" })
        .getByRole("button", { name: "Sự kiện mẫu" })
        .click();
      await page.getByRole("button", { name: "Chỉnh sửa" }).click();
      await expect(page.getByRole("dialog", { name: "Chỉnh sửa sự kiện" })).toBeVisible();
      await screenshot(page, `event-edit-${viewport.width}.png`);
    });

    test("custom recurrence form with long labels", async ({ page }) => {
      await page.getByRole("button", { name: /^Tạo sự kiện/ }).click();
      await page.getByLabel("Lặp lại").selectOption("custom");
      await expect(page.getByRole("dialog", { name: "Tùy chỉnh lặp lại" })).toBeVisible();
      await screenshot(page, `recurrence-custom-${viewport.width}.png`);
    });

    test("settings and idle sync", async ({ page }) => {
      await openSettingsData(page);
      await expect(page.getByText("Chưa đồng bộ trong phiên này")).toBeVisible();
      await screenshot(page, `settings-sync-idle-${viewport.width}.png`);
    });

    test("syncing status", async ({ page }) => {
      const release = await installDriveMock(page, "hold");
      await openSettingsData(page);
      await page.getByRole("button", { name: "Đồng bộ", exact: true }).click();
      await expect(page.getByText("Đang đồng bộ...", { exact: true }).first()).toBeVisible();
      try {
        await screenshot(page, `settings-syncing-${viewport.width}.png`);
      } finally {
        release();
      }
    });

    test("sync error status", async ({ page }) => {
      await installDriveMock(page, "error");
      await openSettingsData(page);
      await page.getByRole("button", { name: "Đồng bộ", exact: true }).click();
      await expect(page.getByText("Đồng bộ lỗi: Mock Drive error")).toBeVisible();
      await screenshot(page, `settings-sync-error-${viewport.width}.png`);
    });

    test("sync success status", async ({ page }) => {
      await installDriveMock(page, "success");
      await openSettingsData(page);
      await page.getByRole("button", { name: "Đồng bộ", exact: true }).click();
      await expect(page.getByText("Đồng bộ thành công")).toBeVisible();
      await screenshot(page, `settings-sync-success-${viewport.width}.png`);
    });

    test("offline status", async ({ page, context }) => {
      await context.setOffline(true);
      await expect(page.getByRole("status", { name: "Mất mạng" })).toBeVisible();
      await screenshot(page, `offline-${viewport.width}.png`);
    });

    test("no horizontal overflow", async ({ page }) => {
      const dimensions = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.innerWidth);
    });

    if (viewport.mobile) {
      test("mobile drawer screenshot", async ({ page }) => {
        await page.getByRole("button", { name: "Mở thanh bên" }).click();
        await expect(page.getByRole("dialog", { name: "Thanh bên" })).toBeVisible();
        await screenshot(page, `mobile-drawer-${viewport.width}.png`);
      });

      test("drawer focus entry, trap, Escape and restore", async ({ page }) => {
        const trigger = page.getByRole("button", { name: "Mở thanh bên" });
        await trigger.click();
        const drawer = page.getByRole("dialog", { name: "Thanh bên" });
        const closeButton = drawer.getByRole("button", { name: "Đóng thanh bên" });
        await expect(drawer).toBeVisible();
        await expect(closeButton).toBeFocused();

        const lastFocusable = drawer.locator("button").last();
        await page.keyboard.press("Shift+Tab");
        await expect(lastFocusable).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(closeButton).toBeFocused();
        await page.keyboard.press("Escape");

        await expect(drawer).toBeHidden();
        await expect(trigger).toBeFocused();
      });

      test("visible controls meet 44px touch target", async ({ page }) => {
        const smallTargets = await page.locator("button, input, select, textarea, [role=button], [role=tab], [role=switch]").evaluateAll((elements) =>
          elements.flatMap((element) => {
            const node = element as HTMLElement;
            const rect = node.getBoundingClientRect();
            const style = window.getComputedStyle(node);
            if (
              node.closest("[inert], [aria-hidden=true]") ||
              style.display === "none" ||
              style.visibility === "hidden" ||
              rect.width === 0 ||
              rect.height === 0
            ) {
              return [];
            }
            return rect.width < 44 || rect.height < 44
              ? [`${node.getAttribute("aria-label") ?? node.textContent?.trim() ?? node.tagName}: ${Math.round(rect.width)}x${Math.round(rect.height)}`]
              : [];
          }),
        );
        expect(smallTargets).toEqual([]);
      });
    } else {
      test("desktop sidebar", async ({ page }) => {
        await expect(page.getByRole("navigation", { name: "Điều hướng chính" })).toBeVisible();
        await screenshot(page, `desktop-sidebar-${viewport.width}.png`);
      });
    }
  });
}

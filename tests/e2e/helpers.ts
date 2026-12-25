import { expect, type Page } from "@playwright/test";

const PIN = "1234";

export async function setup(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-22T10:00:00+07:00"));
  await page.goto("/");
  await page.getByLabel("PIN", { exact: true }).fill(PIN);
  await page.getByLabel("Nhập lại PIN").fill(PIN);
  await page.getByRole("button", { name: "Tạo PIN và mở ứng dụng" }).click();
  await expect(page.locator("#main")).toBeVisible();
  // Lịch mặc định nạp sau khung app; mở form trước lúc đó thì chưa có lịch để chọn.
  await expect(page.getByRole("checkbox", { name: "Chưa phân loại" })).toBeVisible();
}

export async function reopen(page: Page) {
  await page.reload();
  await page.getByLabel("PIN", { exact: true }).fill(PIN);
  await page.getByRole("button", { name: "Mở ứng dụng" }).click();
  await expect(page.locator("#main")).toBeVisible();
}

export async function createEvent(page: Page, title: string) {
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tiêu đề *").fill(title);
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();
}

export type Row = { title: string; deletedAt: number | null; reminders: number[]; recurrence: string[]; endDate: string | null; endTime: string | null };

export const stored = (page: Page, store: "events" | "tasks" | "activities") =>
  page.evaluate(
    (name) =>
      new Promise<Row[]>((resolve) => {
        const open = indexedDB.open("lichviet");
        open.onsuccess = () => {
          const query = open.result.transaction(name).objectStore(name).getAll();
          query.onsuccess = () => {
            resolve(query.result);
            open.result.close();
          };
        };
      }),
    store,
  );

export const storedEvents = (page: Page) => stored(page, "events");

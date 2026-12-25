import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Repository } from "../data/Repository";
import type { CalendarEntity, EventEntity, GoogleAccountEntity, TaskEntity } from "../domain/entities";
import { googleRetryPolicy } from "./googleAuth";
import { formatGoogleSyncResult, syncGoogleAccount } from "./googleSync";

describe("Google sync result", () => {
  it("summarizes pulled and pushed records", () => {
    expect(
      formatGoogleSyncResult({
        calendarsPulled: 2,
        eventsPulled: 3,
        eventsPushed: 1,
        tasksPulled: 4,
        tasksPushed: 2,
        deletedLocally: 1,
        failed: 0,
        failures: [],
      }),
    ).toBe("Đã đồng bộ Google: kéo 9 mục, đẩy 3 mục.");
  });
});

// --- Minimal in-memory Repository and fake Google API, enough to run syncGoogleAccount. ---

type Row = { id: string };

function memoryRepository(seed: { calendars?: CalendarEntity[]; events?: EventEntity[]; tasks?: TaskEntity[] }): Repository {
  const stores: Record<string, Map<string, Row>> = {
    calendars: new Map((seed.calendars ?? []).map((row) => [row.id, row])),
    events: new Map((seed.events ?? []).map((row) => [row.id, row])),
    tasks: new Map((seed.tasks ?? []).map((row) => [row.id, row])),
  };
  const store = (name: string) => (stores[name] ??= new Map());
  return {
    get: async (name: string, id: string) => (store(name).get(id) ?? null),
    list: async (name: string) => [...store(name).values()],
    put: async (name: string, entity: Row) => void store(name).set(entity.id, entity),
    softDelete: async () => undefined,
    restore: async () => undefined,
    permanentDelete: async () => undefined,
    purgeExpired: async () => ({ calendars: 0, events: 0, tasks: 0, activities: 0 }),
    close: () => undefined,
  } as unknown as Repository;
}

const EMAIL = "a@example.com";
const account = { id: "acc", email: EMAIL, displayName: "A", providerAccountId: null, lastAuthorizedAt: 1, createdAt: 1, updatedAt: 1, deletedAt: null } as GoogleAccountEntity;
const token = { value: "t", expiresAt: Date.now() + 3_600_000, scope: "" };

const calendar: CalendarEntity = {
  id: "cal-local", name: "Chưa phân loại", description: "", tone: "blue", hidden: false,
  accountEmail: EMAIL, googleCalendarId: "cal1", defaultReminders: [], createdAt: 1, updatedAt: 1, deletedAt: null,
};

function deletedEvent(): EventEntity {
  return {
    id: "ev-local", calendarId: "cal-local", title: "Họp", date: "2026-12-20", endDate: "2026-12-20", allDay: false,
    start: 540, end: 600, note: "", location: null, busy: "busy", recurrence: [], reminders: [],
    googleEventId: "ev1", googleCalendarId: "cal1", googleEtag: "etag", googleUpdatedAt: 1000,
    createdAt: 1, updatedAt: 2000, deletedAt: 2000,
  } as EventEntity;
}

function deletedTask(): TaskEntity {
  return {
    id: "task-local", title: "Việc", note: "", color: null, parentId: null, dueDate: null, dueTime: null, done: false,
    completedAt: null, important: false, urgent: false, googleAccountEmail: EMAIL, googleTaskListId: "tl1",
    googleTaskId: "t1", googleEtag: "etag", googleUpdatedAt: 1000, createdAt: 1, updatedAt: 2000, deletedAt: 2000,
  };
}

/** Fake Google: lists are empty/cancelled, and every DELETE answers with `deleteStatus`. */
function fakeGoogle(deleteStatus: number, remoteEvent?: { updated: number; title: string }) {
  const calls: Array<{ method: string; url: string }> = [];
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push({ method, url: input });
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (method === "PATCH" || method === "PUT" || method === "POST") return json({ id: "ev1", updated: new Date(20000).toISOString(), etag: "etag2" });
    if (method === "DELETE") return deleteStatus === 204 ? new Response(null, { status: 204 }) : json({ error: { message: "gone" } }, deleteStatus);
    if (input.includes("/users/me/calendarList")) return json({ items: [{ id: "cal1", summary: "Chưa phân loại", primary: true }] });
    if (input.includes("/calendars/cal1/events")) {
      if (!remoteEvent) return json({ items: [{ id: "ev1", status: "cancelled" }] });
      return json({
        items: [{ id: "ev1", status: "confirmed", summary: remoteEvent.title, updated: new Date(remoteEvent.updated).toISOString(), etag: "etag", start: { dateTime: "2026-12-20T09:00:00+07:00" }, end: { dateTime: "2026-12-20T10:00:00+07:00" } }],
      });
    }
    if (input.includes("/users/@me/lists")) return json({ items: [{ id: "tl1" }] });
    if (input.includes("/lists/tl1/tasks")) return json({ items: [] });
    return json({});
  });
  return calls;
}

const realSleep = googleRetryPolicy.sleep;
beforeEach(() => {
  googleRetryPolicy.sleep = async () => undefined; // do not wait for real backoff in tests
});
afterEach(() => {
  googleRetryPolicy.sleep = realSleep;
  vi.unstubAllGlobals();
});

describe.each([410, 404, 204])("syncGoogleAccount: deleting an event removed locally (Google answers %i)", (status) => {
  it("finishes the sync and does not send the DELETE again", async () => {
    const repository = memoryRepository({ calendars: [calendar], events: [deletedEvent()] });
    const calls = fakeGoogle(status);

    await syncGoogleAccount({ repository, token, account, now: 5000 });
    const [event] = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
    expect(event.googleEventId).toBeNull();
    expect(event.deletedAt).toBe(2000);
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);

    await syncGoogleAccount({ repository, token, account, now: 6000 });
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });
});

describe("syncGoogleAccount: deleting a task removed locally", () => {
  it("tolerates 410 and clears the Google link", async () => {
    const repository = memoryRepository({ calendars: [calendar], tasks: [deletedTask()] });
    const calls = fakeGoogle(410);

    await syncGoogleAccount({ repository, token, account, now: 5000 });
    const [task] = (await repository.list("tasks", { includeDeleted: true })) as TaskEntity[];
    expect(task.googleTaskId).toBeNull();
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });
});

describe("syncGoogleAccount: a failing item does not stop the sync", () => {
  it("records a 500 on one delete and still finishes", async () => {
    const repository = memoryRepository({ calendars: [calendar], events: [deletedEvent()], tasks: [deletedTask()] });
    fakeGoogle(500);
    const result = await syncGoogleAccount({ repository, token, account, now: 5000 });
    expect(result.failed).toBe(2); // the event and the task
    expect(result.failures[0]).toContain("Họp");
    const [event] = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
    expect(event.googleEventId).toBe("ev1"); // still linked, so the next sync retries the delete
    expect(formatGoogleSyncResult(result)).toContain("2 mục lỗi");
  });

  it("still aborts when the token is rejected (401)", async () => {
    const repository = memoryRepository({ calendars: [calendar], events: [deletedEvent()] });
    fakeGoogle(401);
    await expect(syncGoogleAccount({ repository, token, account, now: 5000 })).rejects.toThrow();
  });
});

// --- Last-write-wins: local row last synced at 1000 (Google `updated`), edits/deletes compared by time. ---

function liveEvent(updatedAt: number, deletedAt: number | null = null): EventEntity {
  return { ...deletedEvent(), title: "Bản local", updatedAt, deletedAt };
}

async function runConflict(event: EventEntity, remoteUpdated: number) {
  const repository = memoryRepository({ calendars: [calendar], events: [event] });
  const calls = fakeGoogle(204, { updated: remoteUpdated, title: "Bản Google" });
  await syncGoogleAccount({ repository, token, account, now: 30000 });
  const [row] = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
  const count = (method: string) => calls.filter((call) => call.method === method).length;
  return { row, count };
}

describe("syncGoogleAccount: last-write-wins", () => {
  it("pushes a local edit when Google has not changed since the last sync", async () => {
    const { row, count } = await runConflict(liveEvent(9000), 1000);
    expect(count("PATCH") + count("PUT")).toBe(1);
    expect(row.title).toBe("Bản local");
  });

  it("keeps the Google version when it was edited after the local edit", async () => {
    const { row, count } = await runConflict(liveEvent(3000), 5000);
    expect(count("PATCH") + count("PUT")).toBe(0);
    expect(row.title).toBe("Bản Google");
  });

  it("keeps the local version when the local edit is newer than Google's", async () => {
    const { row, count } = await runConflict(liveEvent(9000), 5000);
    expect(count("PATCH") + count("PUT")).toBe(1);
    expect(row.title).toBe("Bản local");
  });

  it("keeps a local deletion deleted and removes it on Google", async () => {
    const { row, count } = await runConflict(liveEvent(9000, 9000), 1000);
    expect(row.deletedAt).not.toBeNull();
    expect(count("PATCH") + count("PUT")).toBe(0);
    expect(count("DELETE")).toBe(1);
  });

  it("restores a locally deleted event that Google edited afterwards", async () => {
    const { row, count } = await runConflict(liveEvent(3000, 3000), 5000);
    expect(row.deletedAt).toBeNull();
    expect(row.title).toBe("Bản Google");
    expect(count("DELETE")).toBe(0);
  });
});

// --- Recurring Events: instances that were changed or cancelled on Google ---

type RawItem = Record<string, unknown>;

/** Fake Google that serves `items` as the Calendar's Event list and records every request body. */
function fakeGoogleWithEvents(items: RawItem[]) {
  const requests: Array<{ method: string; url: string; body: Record<string, unknown> | null }> = [];
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    requests.push({ method, url: input, body: typeof init?.body === "string" ? JSON.parse(init.body) : null });
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    if (method !== "GET") return json({ id: "ev1", updated: new Date(20000).toISOString(), etag: "etag2" });
    if (input.includes("/users/me/calendarList")) return json({ items: [{ id: "cal1", summary: "Chưa phân loại", primary: true }] });
    if (input.includes("/calendars/cal1/events")) return json({ items });
    if (input.includes("/users/@me/lists")) return json({ items: [{ id: "tl1" }] });
    return json({ items: [] });
  });
  return requests;
}

const weeklyMaster = (updated = 1000): RawItem => ({
  id: "ev1", status: "confirmed", summary: "Họp tuần", updated: new Date(updated).toISOString(), etag: "etag",
  recurrence: ["RRULE:FREQ=WEEKLY;BYDAY=SU"],
  start: { dateTime: "2026-12-13T09:00:00+07:00" }, end: { dateTime: "2026-12-13T10:00:00+07:00" },
});

describe("syncGoogleAccount: recurring Event instances", () => {
  it("hides an occurrence that was cancelled on Google", async () => {
    const repository = memoryRepository({ calendars: [calendar] });
    fakeGoogleWithEvents([
      weeklyMaster(),
      { id: "ev1_20261220T020000Z", status: "cancelled", recurringEventId: "ev1", originalStartTime: { dateTime: "2026-12-20T09:00:00+07:00" } },
    ]);
    await syncGoogleAccount({ repository, token, account, now: 5000 });
    const events = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
    expect(events).toHaveLength(1); // no stray row for the cancelled instance
    expect(events[0].recurrence).toContain("EXDATE:2026-12-20");
  });

  it("hides the original occurrence of an instance that was changed on Google, keeping the changed one", async () => {
    const repository = memoryRepository({ calendars: [calendar] });
    fakeGoogleWithEvents([
      weeklyMaster(),
      {
        id: "ev1_20261220T020000Z", status: "confirmed", summary: "Họp tuần (dời giờ)", updated: new Date(1000).toISOString(), etag: "e2",
        recurringEventId: "ev1", originalStartTime: { dateTime: "2026-12-20T09:00:00+07:00" },
        start: { dateTime: "2026-12-20T14:00:00+07:00" }, end: { dateTime: "2026-12-20T15:00:00+07:00" },
      },
    ]);
    await syncGoogleAccount({ repository, token, account, now: 5000 });
    const events = (await repository.list("events", { includeDeleted: true })) as EventEntity[];
    const master = events.find((event) => event.googleEventId === "ev1");
    const changed = events.find((event) => event.googleEventId === "ev1_20261220T020000Z");
    expect(master?.recurrence).toContain("EXDATE:2026-12-20");
    expect(changed?.title).toBe("Họp tuần (dời giờ)");
    expect(changed?.recurrence).toEqual([]);
  });

  it("sends EXDATE in Google's form and leaves out the date of an instance edited on Google", async () => {
    const master: EventEntity = {
      ...deletedEvent(), id: "master", title: "Họp tuần", date: "2026-12-13", endDate: "2026-12-13", deletedAt: null, updatedAt: 9000,
      recurrence: ["RRULE:FREQ=WEEKLY;BYDAY=SU", "EXDATE:2026-12-20,2026-12-27"],
    } as EventEntity;
    const changedInstance: EventEntity = {
      ...deletedEvent(), id: "inst", title: "Họp tuần (dời giờ)", googleEventId: "ev1_20261220T020000Z", deletedAt: null, updatedAt: 1000,
      date: "2026-12-20", endDate: "2026-12-20", recurrence: [],
    } as EventEntity;
    const repository = memoryRepository({ calendars: [calendar], events: [master, changedInstance] });
    const requests = fakeGoogleWithEvents([
      weeklyMaster(),
      {
        id: "ev1_20261220T020000Z", status: "confirmed", summary: "Họp tuần (dời giờ)", updated: new Date(1000).toISOString(), etag: "etag",
        recurringEventId: "ev1", originalStartTime: { dateTime: "2026-12-20T09:00:00+07:00" },
        start: { dateTime: "2026-12-20T09:00:00+07:00" }, end: { dateTime: "2026-12-20T10:00:00+07:00" },
      },
    ]);
    await syncGoogleAccount({ repository, token, account, now: 30000 });
    const patch = requests.find((request) => request.method === "PATCH" && request.url.endsWith("/events/ev1"));
    expect(patch?.body?.recurrence).toEqual(["RRULE:FREQ=WEEKLY;BYDAY=SU", "EXDATE;TZID=Asia/Ho_Chi_Minh:20261227T090000"]);
  });
});

// --- Calendar đã xóa trên máy (FR-CAL-009) ---

describe("syncGoogleAccount: a Calendar removed locally", () => {
  const gone: CalendarEntity = { ...calendar, deletedAt: 90_000, updatedAt: 90_000 };
  const trashed = (patch: Partial<EventEntity> = {}): EventEntity => ({ ...deletedEvent(), updatedAt: 90_000, deletedAt: 90_000, ...patch });

  it("sends no DELETE to Google and does not bring the Calendar back", async () => {
    const repository = memoryRepository({ calendars: [gone], events: [trashed()] });
    const calls = fakeGoogle(204, { updated: 1000, title: "Họp" });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
    expect((await repository.get("calendars", gone.id))?.deletedAt).toBe(90_000);
  });

  it("still sends no DELETE after the Calendar is restored while other Events stay in the trash", async () => {
    const repository = memoryRepository({ calendars: [calendar], events: [trashed({ googleUpdatedAt: null })] });
    const calls = fakeGoogle(204, { updated: 1000, title: "Họp" });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    expect(calls.filter((call) => call.method === "DELETE")).toEqual([]);
  });

  it("still deletes on Google an Event the user removed on its own before removing the Calendar", async () => {
    const repository = memoryRepository({ calendars: [gone], events: [trashed({ deletedAt: 50_000, updatedAt: 50_000 })] });
    const calls = fakeGoogle(204, { updated: 1000, title: "Họp" });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
  });
});

describe("syncGoogleAccount: dấu xóa theo Calendar và trường bị xóa", () => {
  const linked = (patch: Partial<EventEntity> = {}): EventEntity => ({ ...deletedEvent(), deletedAt: null, updatedAt: 90_000, ...patch });

  it("Calendar sống lại (do thiết bị khác) vẫn không xóa bên Google Event đã xóa cùng Calendar", async () => {
    const event = linked({ deletedAt: 90_000, deletedWithCalendarAt: 90_000 });
    const repository = memoryRepository({ calendars: [calendar], events: [event] });
    const calls = fakeGoogle(204, { updated: 1000, title: "Họp" });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    expect(calls.filter((call) => call.method === "DELETE")).toEqual([]);
  });

  it("kéo Calendar không đổi thì không làm mới mốc updatedAt", async () => {
    const synced = { ...calendar, name: "Chưa phân loại" };
    const repository = memoryRepository({ calendars: [synced] });
    fakeGoogle(204);
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    const first = (await repository.get("calendars", synced.id))!;
    await syncGoogleAccount({ repository, token, account, now: 200_000 });
    expect((await repository.get("calendars", synced.id))?.updatedAt).toBe(first.updatedAt);
  });
});

describe("syncGoogleAccount: PATCH sau khi người dùng xóa nội dung", () => {
  async function patchBody(remoteRule: string) {
    const event = { ...deletedEvent(), deletedAt: null, updatedAt: 90_000 };
    const repository = memoryRepository({ calendars: [calendar], events: [event] });
    fakeGoogle(204);
    const base = globalThis.fetch;
    let body: Record<string, unknown> = {};
    vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
      if (init?.method === "PATCH") body = JSON.parse(String(init.body)) as Record<string, unknown>;
      if ((init?.method ?? "GET") !== "GET" || !input.includes("/calendars/cal1/events")) return base(input, init);
      const remote = { id: "ev1", summary: "Họp", updated: new Date(1000).toISOString(), recurrence: [remoteRule], start: { date: "2026-12-20" }, end: { date: "2026-12-21" } };
      return new Response(JSON.stringify({ items: [remote] }), { headers: { "Content-Type": "application/json" } });
    });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    return body;
  }

  it("gửi giá trị rỗng để Google xóa lặp, ghi chú, địa điểm", async () => {
    expect(await patchBody("RRULE:FREQ=DAILY")).toMatchObject({ recurrence: [], description: "", location: "" });
  });

  it("không đụng quy tắc lặp mà app không đọc được", async () => {
    expect(await patchBody("RRULE:FREQ=MONTHLY;BYDAY=MO,TU;BYSETPOS=1")).not.toHaveProperty("recurrence");
  });
});

describe("syncGoogleAccount: sự kiện dùng nhắc mặc định của Google", () => {
  /** Kéo một sự kiện `useDefault`, sửa trên máy bằng `patch`, đồng bộ lại và trả về body PATCH. */
  async function editAfterPull(patch: Partial<EventEntity>) {
    const repository = memoryRepository({ calendars: [calendar] });
    let body: Record<string, unknown> = {};
    const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
    vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
      if (init?.method === "PATCH") {
        body = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ id: "ev1", updated: new Date(200_000).toISOString() });
      }
      if (input.includes("/users/me/calendarList")) {
        return json({ items: [{ id: "cal1", primary: true, defaultReminders: [{ method: "popup", minutes: 30 }] }] });
      }
      if (input.includes("/calendars/cal1/events")) {
        return json({
          items: [{ id: "ev1", summary: "Họp", updated: new Date(1000).toISOString(), reminders: { useDefault: true }, start: { dateTime: "2026-12-20T09:00:00+07:00" }, end: { dateTime: "2026-12-20T10:00:00+07:00" } }],
        });
      }
      if (input.includes("/users/@me/lists")) return json({ items: [{ id: "tl1" }] });
      return json({ items: [] });
    });
    await syncGoogleAccount({ repository, token, account, now: 100_000 });
    const [pulled] = (await repository.list("events")) as EventEntity[];
    await repository.put("events", { ...pulled!, ...patch, updatedAt: 150_000 });
    await syncGoogleAccount({ repository, token, account, now: 160_000 });
    return { pulled: pulled!, body };
  }

  it("hiện đúng mốc nhắc mặc định và đổi tên không làm mất nó bên Google", async () => {
    const { pulled, body } = await editAfterPull({ title: "Mới" });
    expect(pulled.reminders).toEqual([30]);
    expect(body).toMatchObject({ summary: "Mới" });
    expect(body).not.toHaveProperty("reminders");
  });

  it("người dùng chọn Không nhắc thì gửi lên Google", async () => {
    const { body } = await editAfterPull({ reminders: [] });
    expect(body.reminders).toEqual({ useDefault: false, overrides: [] });
  });
});

import { describe, expect, it } from "vitest";
import type { SyncSnapshot } from "./syncTypes";
import { mergeRecord, mergeSnapshots } from "./merge";
import type { TombstoneEntity } from "./entities";
import type { SanitizedCalendar } from "./syncTypes";

function tombstone(storeName: string, recordId: string, updatedAt: number): TombstoneEntity {
  return {
    id: `${storeName}:${recordId}`,
    storeName: storeName as TombstoneEntity["storeName"],
    recordId,
    deletedAt: updatedAt,
    createdAt: updatedAt,
    updatedAt,
  };
}

function calendarRecord(
  id: string,
  updatedAt: number,
  deletedAt: number | null = null
): SanitizedCalendar {
  return {
    id,
    name: "Test",
    description: "",
    tone: "blue",
    hidden: false,
    defaultReminders: [],
    createdAt: 1,
    updatedAt,
    deletedAt,
  };
}

const EMPTY_SNAPSHOT: SyncSnapshot = {
  version: 1,
  syncedAt: 1,
  calendars: [],
  events: [],
  tasks: [],
  activities: [],
  settings: [],
  tombstones: [],
};

describe("mergeRecord", () => {
  it("local wins when updatedAt is higher", () => {
    const result = mergeRecord({
      local: { id: "1", updatedAt: 100, deletedAt: null },
      remote: { id: "1", updatedAt: 50, deletedAt: null },
      localTombstone: null,
      remoteTombstone: null,
    });
    expect(result.winner).toBe("local");
    expect(result.payload?.updatedAt).toBe(100);
    expect(result.tombstone).toBeNull();
  });

  it("remote wins when updatedAt is higher", () => {
    const result = mergeRecord({
      local: { id: "1", updatedAt: 50, deletedAt: null },
      remote: { id: "1", updatedAt: 100, deletedAt: null },
      localTombstone: null,
      remoteTombstone: null,
    });
    expect(result.winner).toBe("remote");
    expect(result.payload?.updatedAt).toBe(100);
  });

  it("equal updatedAt: deleted wins over alive", () => {
    const result = mergeRecord({
      local: { id: "1", updatedAt: 100, deletedAt: null },
      remote: { id: "1", updatedAt: 100, deletedAt: 100 },
      localTombstone: null,
      remoteTombstone: null,
    });
    expect(result.winner).toBe("remote");
    expect(result.payload?.deletedAt).toBe(100);
  });

  it("equal updatedAt: both deleted, local wins", () => {
    const result = mergeRecord({
      local: { id: "1", updatedAt: 100, deletedAt: 100 },
      remote: { id: "1", updatedAt: 100, deletedAt: 100 },
      localTombstone: null,
      remoteTombstone: null,
    });
    expect(result.winner).toBe("local");
  });

  it("local payload + remote tombstone: remote tombstone wins if newer", () => {
    const result = mergeRecord({
      local: { id: "1", updatedAt: 50, deletedAt: null },
      remote: null,
      localTombstone: null,
      remoteTombstone: tombstone("calendars", "1", 100),
    });
    expect(result.winner).toBe("remote");
    expect(result.payload).toBeNull();
    expect(result.tombstone?.updatedAt).toBe(100);
  });

  it("local tombstone + remote payload: local tombstone wins if newer", () => {
    const result = mergeRecord({
      local: null,
      remote: { id: "1", updatedAt: 50, deletedAt: null },
      localTombstone: tombstone("calendars", "1", 100),
      remoteTombstone: null,
    });
    expect(result.winner).toBe("local");
    expect(result.payload).toBeNull();
    expect(result.tombstone?.updatedAt).toBe(100);
  });

  it("both tombstones: newer wins", () => {
    const result = mergeRecord({
      local: null,
      remote: null,
      localTombstone: tombstone("calendars", "1", 50),
      remoteTombstone: tombstone("calendars", "1", 100),
    });
    expect(result.winner).toBe("remote");
    expect(result.payload).toBeNull();
    expect(result.tombstone?.updatedAt).toBe(100);
  });

  it("no records returns equal", () => {
    const result = mergeRecord({
      local: null,
      remote: null,
      localTombstone: null,
      remoteTombstone: null,
    });
    expect(result.winner).toBe("equal");
    expect(result.payload).toBeNull();
    expect(result.tombstone).toBeNull();
  });
});

describe("mergeSnapshots", () => {
  it("keeps local alive payload when local updatedAt is higher", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 50)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(1);
    expect((merged.calendars[0] as { updatedAt: number }).updatedAt).toBe(100);
    expect(merged.tombstones).toHaveLength(0);
  });

  it("keeps remote alive payload when remote updatedAt is higher", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 50)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(1);
    expect((merged.calendars[0] as { updatedAt: number }).updatedAt).toBe(100);
  });

  it("equal updatedAt: deleted payload wins and is kept", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100, null)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100, 100)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(1);
    expect((merged.calendars[0] as { deletedAt: number | null }).deletedAt).toBe(100);
  });

  it("payload deletedAt !== null within 90 days is kept", () => {
    const now = Date.now();
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", now, now)],
    };
    const remote: SyncSnapshot = { ...EMPTY_SNAPSHOT };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(1);
    expect((merged.calendars[0] as { deletedAt: number | null }).deletedAt).toBe(now);
  });

  it("remote tombstone wins over local alive payload when tombstone newer", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 50)],
      tombstones: [],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      tombstones: [tombstone("calendars", "c1", 100)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(0);
    expect(merged.tombstones).toHaveLength(1);
    expect((merged.tombstones[0] as { updatedAt: number }).updatedAt).toBe(100);
  });

  it("local tombstone wins over remote alive payload when tombstone newer", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      tombstones: [tombstone("calendars", "c1", 100)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 50)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(0);
    expect(merged.tombstones).toHaveLength(1);
    expect((merged.tombstones[0] as { updatedAt: number }).updatedAt).toBe(100);
  });

  it("does not keep payload and tombstone simultaneously for same id", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 50)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100)],
      tombstones: [tombstone("calendars", "c1", 75)],
    };
    const merged = mergeSnapshots(local, remote);
    const c1Payloads = merged.calendars.filter((p) => (p as { id: string }).id === "c1");
    const c1Tombstones = merged.tombstones.filter((t) => t.recordId === "c1");
    expect(c1Payloads).toHaveLength(1);
    expect(c1Tombstones).toHaveLength(0);
  });

  it("newer payload removes older tombstone", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      tombstones: [tombstone("calendars", "c1", 50)],
    };
    const remote: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      calendars: [calendarRecord("c1", 100)],
    };
    const merged = mergeSnapshots(local, remote);
    expect(merged.calendars).toHaveLength(1);
    expect((merged.calendars[0] as { updatedAt: number }).updatedAt).toBe(100);
    expect(merged.tombstones.filter((t) => t.recordId === "c1")).toHaveLength(0);
  });

  it("RRULE/RDATE/EXDATE arrays are not modified (whole record chosen)", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      events: [
        {
          id: "e1",
          calendarId: "c1",
          title: "Họp",
          date: "2026-12-20",
          endDate: "2026-12-20",
          allDay: false,
          start: 540,
          end: 600,
          note: "",
          location: null,
          busy: "busy",
          recurrence: ["RRULE:FREQ=WEEKLY", "EXDATE:2026-12-27"],
          reminders: [],
          createdAt: 1,
          updatedAt: 100,
          deletedAt: null,
        },
      ],
    };
    const remote: SyncSnapshot = { ...EMPTY_SNAPSHOT };
    const merged = mergeSnapshots(local, remote);
    expect(merged.events).toHaveLength(1);
    const ev = merged.events[0] as { recurrence: string[] };
    expect(ev.recurrence).toContain("RRULE:FREQ=WEEKLY");
    expect(ev.recurrence).toContain("EXDATE:2026-12-27");
  });

  it("mergeSnapshots returns SyncSnapshot with tombstones", () => {
    const local: SyncSnapshot = {
      ...EMPTY_SNAPSHOT,
      tombstones: [tombstone("events", "e1", 100)],
    };
    const remote: SyncSnapshot = { ...EMPTY_SNAPSHOT };
    const merged = mergeSnapshots(local, remote);
    expect(merged.tombstones).toHaveLength(1);
    expect((merged.tombstones[0] as { id: string }).id).toBe("events:e1");
  });
});
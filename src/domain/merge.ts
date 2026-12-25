import type { TombstoneEntity } from "./entities";
import type { SyncSnapshot } from "./syncTypes";

export type MergeableRecord = {
  id: string;
  updatedAt: number;
  deletedAt: number | null;
};

export type MergeInput<T extends MergeableRecord> = {
  local: T | null;
  remote: T | null;
  localTombstone: TombstoneEntity | null;
  remoteTombstone: TombstoneEntity | null;
};

export type MergeOutput<T extends MergeableRecord> = {
  winner: "local" | "remote" | "equal";
  payload: T | null;
  tombstone: TombstoneEntity | null;
};

export function mergeRecord<T extends MergeableRecord>(
  input: MergeInput<T>
): MergeOutput<T> {
  type Version = {
    source: "local" | "remote";
    updatedAt: number;
    isDeleted: boolean;
    payload: T | null;
    tombstone: TombstoneEntity | null;
  };

  const versions: Version[] = [];

  if (input.local) {
    versions.push({
      source: "local",
      updatedAt: input.local.updatedAt,
      isDeleted: input.local.deletedAt !== null,
      payload: input.local,
      tombstone: null,
    });
  }

  if (input.localTombstone) {
    versions.push({
      source: "local",
      updatedAt: input.localTombstone.updatedAt,
      isDeleted: true,
      payload: null,
      tombstone: input.localTombstone,
    });
  }

  if (input.remote) {
    versions.push({
      source: "remote",
      updatedAt: input.remote.updatedAt,
      isDeleted: input.remote.deletedAt !== null,
      payload: input.remote,
      tombstone: null,
    });
  }

  if (input.remoteTombstone) {
    versions.push({
      source: "remote",
      updatedAt: input.remoteTombstone.updatedAt,
      isDeleted: true,
      payload: null,
      tombstone: input.remoteTombstone,
    });
  }

  if (versions.length === 0) {
    return { winner: "equal", payload: null, tombstone: null };
  }

  versions.sort((a, b) => {
    if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
    if (a.isDeleted !== b.isDeleted) return a.isDeleted ? -1 : 1;
    return 0;
  });

  const winner = versions[0];
  return {
    winner: winner.source,
    payload: winner.payload,
    tombstone: winner.tombstone,
  };
}

type StoreSnapshotEntry = {
  id: string;
  updatedAt: number;
  deletedAt: number | null;
};

function extractMergeable<T extends StoreSnapshotEntry>(
  record: T | null
): { id: string; updatedAt: number; deletedAt: number | null } | null {
  if (!record) return null;
  return {
    id: record.id,
    updatedAt: record.updatedAt,
    deletedAt: record.deletedAt,
  };
}

export function mergeSnapshots(local: SyncSnapshot, remote: SyncSnapshot): SyncSnapshot {
  const stores = ["calendars", "events", "tasks", "activities", "settings"] as const;

  const result: SyncSnapshot = {
    version: local.version,
    syncedAt: Date.now(),
    calendars: [],
    events: [],
    tasks: [],
    activities: [],
    settings: [],
    tombstones: [],
  };

  const tombstoneMap = new Map<string, TombstoneEntity>();
  for (const t of local.tombstones) tombstoneMap.set(t.id, t);
  for (const t of remote.tombstones) {
    const existing = tombstoneMap.get(t.id);
    if (!existing || t.updatedAt > existing.updatedAt) {
      tombstoneMap.set(t.id, t);
    }
  }

  for (const storeName of stores) {
    const localPayloads = (local as unknown as Record<string, unknown[]>)[storeName];
    const remotePayloads = (remote as unknown as Record<string, unknown[]>)[storeName];

    const allIds = new Set<string>();
    for (const p of localPayloads ?? []) {
      const item = p as { id: string };
      allIds.add(item.id);
    }
    for (const p of remotePayloads ?? []) {
      const item = p as { id: string };
      allIds.add(item.id);
    }
    for (const t of tombstoneMap.values()) {
      if (t.storeName === storeName) allIds.add(t.recordId);
    }

    const mergedPayloads: unknown[] = [];

    for (const id of allIds) {
      const localPayload = (localPayloads ?? []).find((p) => (p as { id: string }).id === id);
      const remotePayload = (remotePayloads ?? []).find((p) => (p as { id: string }).id === id);
      const tombstoneId = `${storeName}:${id}`;
      const localTombstone = tombstoneMap.get(tombstoneId) ?? null;
      const remoteTombstone = tombstoneMap.get(tombstoneId) ?? null;

      const output = mergeRecord({
        local: localPayload as MergeableRecord | null,
        remote: remotePayload as MergeableRecord | null,
        localTombstone,
        remoteTombstone,
      });

      if (output.payload && output.payload.deletedAt !== null) {
        mergedPayloads.push(output.payload);
      } else if (output.payload) {
        mergedPayloads.push(output.payload);
        tombstoneMap.delete(tombstoneId);
      } else if (output.tombstone) {
        // Tombstone thắng, giữ tombstone, không có payload
      }
    }

    (result as unknown as Record<string, unknown[]>)[storeName] = mergedPayloads;
  }

  result.tombstones = [...tombstoneMap.values()];
  return result;
}
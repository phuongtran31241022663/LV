import type { Repository, RepositorySyncChanges } from "./Repository";
import type { EntityStoreName, StoreEntity, TombstoneEntity, TombstoneStoreName } from "../domain/entities";

const DATABASE_NAME = "lichviet";
export const DATABASE_VERSION = 2;
const STORE_NAMES: EntityStoreName[] = [
  "calendars",
  "events",
  "tasks",
  "activities",
  "settings",
  "googleAccounts",
];
const TRASH_STORES = ["calendars", "events", "tasks", "activities"] as const;

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error ?? new Error("IndexedDB request failed.")), {
      once: true,
    });
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener("complete", () => resolve(), { once: true });
    transaction.addEventListener("abort", () => reject(transaction.error ?? new Error("IndexedDB transaction aborted.")), {
      once: true,
    });
    transaction.addEventListener("error", () => reject(transaction.error ?? new Error("IndexedDB transaction failed.")), {
      once: true,
    });
  });
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Trình duyệt này không hỗ trợ IndexedDB."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.addEventListener("upgradeneeded", (event) => {
      const database = request.result;
      const oldVersion = (event as IDBVersionChangeEvent).oldVersion;
      if (oldVersion < 1) {
        for (const name of STORE_NAMES) {
          if (database.objectStoreNames.contains(name)) continue;
          const store = database.createObjectStore(name, { keyPath: "id" });
          store.createIndex("updatedAt", "updatedAt", { unique: false });
          store.createIndex("deletedAt", "deletedAt", { unique: false });
        }
      }
      if (oldVersion < 2) {
        // Migration v1 → v2: Tạo store tombstones riêng (không có trong STORE_NAMES)
        // để tránh tạo index sai cho database mới.
        if (!database.objectStoreNames.contains("tombstones")) {
          const store = database.createObjectStore("tombstones", { keyPath: "id" });
          store.createIndex("storeName", "storeName", { unique: false });
          store.createIndex("deletedAt", "deletedAt", { unique: false });
          store.createIndex("storeNameRecordId", ["storeName", "recordId"], { unique: true });
        }
        // Migration không tạo tombstone cho dữ liệu đã xóa trước migration.
      }
    });
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error ?? new Error("Không mở được kho dữ liệu.")), {
      once: true,
    });
    request.addEventListener("blocked", () => reject(new Error("Kho dữ liệu đang bị khóa ở một thẻ khác.")), {
      once: true,
    });
  });
}

/** IndexedDB adapter. Schema upgrades only add stores/indexes; they never clear user data. */
export class IndexedDbRepository implements Repository {
  private constructor(private readonly database: IDBDatabase) {}

  static async open(): Promise<IndexedDbRepository> {
    return new IndexedDbRepository(await openDatabase());
  }

  async get<K extends EntityStoreName>(storeName: K, id: string): Promise<StoreEntity<K> | null> {
    const transaction = this.database.transaction(storeName, "readonly");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const result = await requestResult(transaction.objectStore(storeName).get(id));
    await done;
    return (result as StoreEntity<K> | undefined) ?? null;
  }

  async list<K extends EntityStoreName>(
    storeName: K,
    options: { includeDeleted?: boolean } = {},
  ): Promise<StoreEntity<K>[]> {
    const transaction = this.database.transaction(storeName, "readonly");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const results = await requestResult(transaction.objectStore(storeName).getAll());
    await done;
    const entities = results as StoreEntity<K>[];
    return options.includeDeleted ? entities : entities.filter((entity) => entity.deletedAt === null);
  }

  async put<K extends EntityStoreName>(storeName: K, entity: StoreEntity<K>): Promise<void> {
    const transaction = this.database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    transaction.objectStore(storeName).put(entity);
    await done;
  }

  async softDelete(
    storeName: "calendars" | "events" | "tasks" | "activities",
    id: string,
    deletedAt = Date.now(),
  ): Promise<void> {
    const transaction = this.database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const objectStore = transaction.objectStore(storeName);
    const current = await requestResult(objectStore.get(id));
    if (!current) {
      transaction.abort();
      throw new Error("Không tìm thấy bản ghi cần xóa.");
    }
    const entity = current as StoreEntity<typeof storeName>;
    objectStore.put({ ...entity, deletedAt, updatedAt: Date.now() });
    await done;
  }

  async restore(
    storeName: "calendars" | "events" | "tasks" | "activities",
    id: string,
  ): Promise<void> {
    const transaction = this.database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const objectStore = transaction.objectStore(storeName);
    const current = await requestResult(objectStore.get(id));
    if (!current) {
      transaction.abort();
      throw new Error("Không tìm thấy bản ghi cần khôi phục.");
    }
    const entity = current as StoreEntity<typeof storeName>;
    objectStore.put({ ...entity, deletedAt: null, updatedAt: Date.now() });

    // Xóa tombstone nếu tồn tại (trong cùng transaction)
    try {
      const tombstoneStore = transaction.objectStore("tombstones");
      const tombstoneId = `${storeName}:${id}`;
      const existingTombstone = await requestResult(tombstoneStore.get(tombstoneId));
      if (existingTombstone) {
        tombstoneStore.delete(tombstoneId);
      }
    } catch {
      // Tombstone store có thể chưa có nếu database chưa migration; bỏ qua.
    }

    await done;
  }

  async permanentDelete(
    storeName: "calendars" | "events" | "tasks" | "activities" | "googleAccounts",
    id: string,
  ): Promise<void> {
    const transaction = this.database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);

    // Chỉ tạo tombstone cho business records (không phải googleAccounts)
    if (storeName !== "googleAccounts") {
      const objectStore = transaction.objectStore(storeName);
      const current = await requestResult(objectStore.get(id));
      if (current) {
        const tombstoneStore = transaction.objectStore("tombstones");
        const tombstone: TombstoneEntity = {
          id: `${storeName}:${id}`,
          storeName: storeName as TombstoneStoreName,
          recordId: id,
          deletedAt: Date.now(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        tombstoneStore.put(tombstone);
      }
    }

    transaction.objectStore(storeName).delete(id);
    await done;
  }

  async purgeExpired(before: number): Promise<Record<EntityStoreName, number>> {
    const transaction = this.database.transaction([...TRASH_STORES, "tombstones"], "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const counts: Record<EntityStoreName, number> = {
      calendars: 0,
      events: 0,
      tasks: 0,
      activities: 0,
      settings: 0,
      googleAccounts: 0,
      tombstones: 0,
    };

    await Promise.all(
      TRASH_STORES.map(async (storeName) => {
        const objectStore = transaction.objectStore(storeName);
        const entities = (await requestResult(objectStore.getAll())) as Array<{ id: string; deletedAt: number | null }>;
        const tombstoneStore = transaction.objectStore("tombstones");
        for (const entity of entities) {
          if (entity.deletedAt !== null && entity.deletedAt < before) {
            const tombstone: TombstoneEntity = {
              id: `${storeName}:${entity.id}`,
              storeName: storeName as TombstoneStoreName,
              recordId: entity.id,
              deletedAt: entity.deletedAt,
              createdAt: entity.deletedAt,
              updatedAt: entity.deletedAt,
            };
            tombstoneStore.put(tombstone);
            objectStore.delete(entity.id);
            counts[storeName] += 1;
          }
        }
      }),
    );
    await done;
    return counts;
  }

  async listTombstones(storeName?: TombstoneStoreName): Promise<TombstoneEntity[]> {
    const transaction = this.database.transaction("tombstones", "readonly");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    const store = transaction.objectStore("tombstones");
    const all = (await requestResult(store.getAll())) as TombstoneEntity[];
    await done;
    if (!storeName) return all;
    return all.filter((t) => t.storeName === storeName);
  }

  async putTombstone(tombstone: TombstoneEntity): Promise<void> {
    const transaction = this.database.transaction("tombstones", "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    transaction.objectStore("tombstones").put(tombstone);
    await done;
  }

  async deleteTombstone(id: string): Promise<void> {
    const transaction = this.database.transaction("tombstones", "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);
    transaction.objectStore("tombstones").delete(id);
    await done;
  }

  async applySyncChanges(changes: RepositorySyncChanges): Promise<void> {
    const stores = new Set<EntityStoreName>(["tombstones"]);
    for (const change of changes.entities) stores.add(change.store);
    const transaction = this.database.transaction([...stores], "readwrite");
    const done = transactionDone(transaction);
    void done.catch(() => undefined);

    try {
      for (const tombstone of changes.tombstones) {
        transaction.objectStore("tombstones").put(tombstone);
      }
      for (const id of changes.deleteTombstoneIds) {
        transaction.objectStore("tombstones").delete(id);
      }
      for (const change of changes.entities) {
        transaction.objectStore(change.store).put(change.entity);
      }
      await done;
    } catch (reason) {
      try {
        transaction.abort();
      } catch {
        // The transaction may already be aborting or complete.
      }
      await done.catch(() => undefined);
      throw reason;
    }
  }

  close(): void {
    this.database.close();
  }
}

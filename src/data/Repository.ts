import type { EntityByStore, EntityStoreName, StoreEntity, TombstoneEntity, TombstoneStoreName } from "../domain/entities";

export type ListOptions = {
  includeDeleted?: boolean;
};

export type RepositorySyncChanges = {
  entities: Array<{ store: EntityStoreName; entity: StoreEntity<EntityStoreName> }>;
  tombstones: TombstoneEntity[];
  deleteTombstoneIds: string[];
};

/** All persisted application data must pass through this interface. */
export interface Repository {
  get<K extends EntityStoreName>(store: K, id: string): Promise<StoreEntity<K> | null>;
  list<K extends EntityStoreName>(store: K, options?: ListOptions): Promise<StoreEntity<K>[]>;
  put<K extends EntityStoreName>(store: K, entity: StoreEntity<K>): Promise<void>;
  softDelete(store: Exclude<EntityStoreName, "settings" | "googleAccounts" | "tombstones">, id: string, deletedAt?: number): Promise<void>;
  restore(store: Exclude<EntityStoreName, "settings" | "googleAccounts" | "tombstones">, id: string): Promise<void>;
  permanentDelete(store: Exclude<EntityStoreName, "settings">, id: string): Promise<void>;
  purgeExpired(before: number): Promise<Record<Exclude<EntityStoreName, "settings" | "googleAccounts">, number>>;
  close(): void;

  /** Tombstone methods. Tombstones are not business records and must not be managed via softDelete/restore/permanentDelete. */
  listTombstones(storeName?: TombstoneStoreName): Promise<TombstoneEntity[]>;
  putTombstone(tombstone: TombstoneEntity): Promise<void>;
  deleteTombstone(id: string): Promise<void>;
  /** Apply a sync batch atomically across business stores and tombstones. */
  applySyncChanges(changes: RepositorySyncChanges): Promise<void>;
}

export type RepositoryStores = { [K in EntityStoreName]: EntityByStore[K] };

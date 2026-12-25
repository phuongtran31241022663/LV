import { useCallback, useEffect, useState } from "react";
import type { ActivityEntity } from "../domain/entities";
import { useRepository } from "../data/RepositoryProvider";
import { errorMessage } from "./errors";
import { createQueue, tempId, upsertLocal, type StoreError } from "./sync";
import { assertValid, validateActivity } from "../domain/validation";

export type ActivityType = "point" | "range";
export type ActivityStatus = "in_progress" | "completed" | "cancelled";

export type ActivityRecord = {
  id: string;
  title: string;
  type: ActivityType;
  date: string;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
  note: string;
  status: ActivityStatus | null;
  createdAt: number;
  updatedAt: number;
};

export type TrashedActivity = ActivityRecord & { deletedAt: number };

type ActivityInput = Omit<ActivityRecord, "id" | "createdAt" | "updatedAt" | "status"> & {
  id?: string;
  status?: ActivityStatus | null;
};

export function activityDurationMinutes(activity: ActivityRecord): number | null {
  if (activity.type !== "range" || activity.status !== "completed" || !activity.startTime || !activity.endTime) return null;
  const toEpoch = (dateKey: string, time: string): number | null => {
    const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    const clock = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!date || !clock) return null;
    return Date.UTC(Number(date[1]), Number(date[2]) - 1, Number(date[3]), Number(clock[1]), Number(clock[2]));
  };
  const start = toEpoch(activity.date, activity.startTime);
  const end = toEpoch(activity.endDate ?? activity.date, activity.endTime);
  if (start === null || end === null || end < start) return null;
  return Math.round((end - start) / 60000);
}

function activityFromEntity(entity: ActivityEntity): ActivityRecord {
  return {
    id: entity.id,
    title: entity.title,
    type: entity.kind,
    date: entity.date,
    startTime: entity.startTime,
    endDate: entity.endDate,
    endTime: entity.endTime,
    note: entity.note,
    status: entity.status,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

function activityToEntity(activity: ActivityRecord, now: number, createdAt = now): ActivityEntity {
  return {
    id: activity.id,
    title: activity.title.trim(),
    kind: activity.type,
    date: activity.date,
    startTime: activity.startTime,
    endDate: activity.endDate,
    endTime: activity.endTime,
    note: activity.note ?? "",
    status: activity.status,
    createdAt,
    updatedAt: now,
    deletedAt: null,
  };
}

/** Store Activity local-first. Completed và Cancelled vẫn được lưu như dữ liệu nghiệp vụ. */
export function useActivityStore() {
  const repository = useRepository();
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [trashActivities, setTrashActivities] = useState<TrashedActivity[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<StoreError | null>(null);
  const [enqueue] = useState(createQueue);

  const loadAll = useCallback(
    () =>
      enqueue(async () => {
        try {
          const rows = (await repository.list("activities", { includeDeleted: true })) as ActivityEntity[];
          setActivities(rows.filter((row) => row.deletedAt === null).map(activityFromEntity));
          setTrashActivities(
            rows
              .filter((row): row is ActivityEntity & { deletedAt: number } => row.deletedAt !== null)
              .map((row) => ({ ...activityFromEntity(row), deletedAt: row.deletedAt })),
          );
        } catch (reason) {
          setError({ message: errorMessage(reason, "Không tải được hoạt động cục bộ.") });
        } finally {
          setReady(true);
        }
      }),
    [enqueue, repository],
  );

  const fail = useCallback(
    (reason: unknown, fallback: string) => {
      setError({ message: errorMessage(reason, fallback) });
      void loadAll();
    },
    [loadAll],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const saveActivity = useCallback(
    (input: ActivityInput) => {
      const now = Date.now();
      const existing = input.id ? activities.find((activity) => activity.id === input.id) : undefined;
      const status: ActivityStatus | null =
        input.type === "point"
          ? null
          : input.status === "cancelled"
            ? "cancelled"
            : input.startTime && input.endTime
              ? "completed"
              : "in_progress";
      const next: ActivityRecord = {
        ...input,
        id: input.id ?? tempId(),
        status,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      assertValid(validateActivity(next));
      setActivities((items) => (existing ? upsertLocal(items, next.id, next) : [next, ...items]));
      enqueue(async () => {
        try {
          await repository.put("activities", activityToEntity(next, now, next.createdAt));
        } catch (reason) {
          fail(reason, "Không lưu được hoạt động cục bộ.");
        }
      });
    },
    [activities, enqueue, fail, repository],
  );

  const cancelActivity = useCallback(
    (id: string) => {
      const current = activities.find((activity) => activity.id === id);
      if (!current || current.status !== "in_progress") return;
      const next: ActivityRecord = {
        ...current,
        status: "cancelled",
        endDate: null,
        endTime: null,
        updatedAt: Date.now(),
      };
      setActivities((items) => items.map((activity) => (activity.id === id ? next : activity)));
      enqueue(async () => {
        try {
          await repository.put("activities", activityToEntity(next, next.updatedAt, next.createdAt));
        } catch (reason) {
          fail(reason, "Không hủy được hoạt động cục bộ.");
        }
      });
    },
    [activities, enqueue, fail, repository],
  );

  const removeActivity = useCallback(
    (id: string) => {
      const target = activities.find((activity) => activity.id === id);
      if (!target) return;
      const deletedAt = Date.now();
      setActivities((items) => items.filter((activity) => activity.id !== id));
      setTrashActivities((items) => [{ ...target, deletedAt }, ...items]);
      enqueue(async () => {
        try {
          await repository.softDelete("activities", id, deletedAt);
        } catch (reason) {
          fail(reason, "Không xóa được hoạt động cục bộ.");
        }
      });
    },
    [activities, enqueue, fail, repository],
  );

  const restoreActivity = useCallback(
    (item: TrashedActivity) => {
      const { deletedAt: _deletedAt, ...clean } = item;
      setTrashActivities((items) => items.filter((activity) => activity.id !== item.id));
      setActivities((items) => (items.some((activity) => activity.id === clean.id) ? items : [clean, ...items]));
      enqueue(async () => {
        try {
          await repository.restore("activities", item.id);
          void loadAll();
        } catch (reason) {
          fail(reason, "Không khôi phục được hoạt động cục bộ.");
        }
      });
    },
    [enqueue, fail, loadAll, repository],
  );

  const permanentDeleteActivity = useCallback(
    (id: string) => {
      setTrashActivities((items) => items.filter((activity) => activity.id !== id));
      enqueue(async () => {
        try {
          await repository.permanentDelete("activities", id);
        } catch (reason) {
          fail(reason, "Không xóa vĩnh viễn được hoạt động.");
        }
      });
    },
    [enqueue, fail, repository],
  );

  return {
    activities,
    trashActivities,
    ready,
    error,
    loadAll,
    saveActivity,
    cancelActivity,
    removeActivity,
    restoreActivity,
    permanentDeleteActivity,
  };
}

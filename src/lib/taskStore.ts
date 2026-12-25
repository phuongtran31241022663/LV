import { useCallback, useEffect, useState } from "react";
import type { TaskEntity } from "../domain/entities";
import { useRepository } from "../data/RepositoryProvider";
import { errorMessage } from "./errors";
import { createQueue, tempId, upsertLocal, type StoreError } from "./sync";
import type { Task, TaskInput } from "./tasks";
import { assertValid, validateTask } from "../domain/validation";
import { tasksToRestore } from "../domain/taskTrash";

export type TrashedTask = Task & { deletedAt: number };

function taskFromEntity(entity: TaskEntity): Task {
  return {
    id: entity.id,
    title: entity.title,
    done: entity.done,
    parentId: entity.parentId,
    dueDate: entity.dueDate,
    dueTime: entity.dueTime,
    important: entity.important,
    urgent: entity.urgent,
    note: entity.note,
    color: entity.color ?? undefined,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    completedAt: entity.completedAt,
    googleAccountEmail: entity.googleAccountEmail ?? null,
    googleTaskListId: entity.googleTaskListId ?? null,
    googleTaskId: entity.googleTaskId ?? null,
    googleEtag: entity.googleEtag ?? null,
    googleUpdatedAt: entity.googleUpdatedAt ?? null,
  };
}

function taskToEntity(task: Task, now: number, createdAt = now): TaskEntity {
  return {
    id: task.id,
    title: task.title.trim(),
    note: task.note ?? "",
    color: task.color ?? null,
    parentId: task.parentId,
    dueDate: task.dueDate,
    dueTime: task.dueDate ? task.dueTime : null,
    done: task.done,
    completedAt: task.done ? (task.completedAt ?? now) : null,
    googleAccountEmail: task.googleAccountEmail ?? null,
    googleTaskListId: task.googleTaskListId ?? null,
    googleTaskId: task.googleTaskId ?? null,
    googleEtag: task.googleEtag ?? null,
    googleUpdatedAt: task.googleUpdatedAt ?? null,
    important: task.important,
    urgent: task.urgent,
    createdAt,
    updatedAt: now,
    deletedAt: null,
  };
}

/** Store Task local-first. Task quá hạn vẫn được tính trong domain, không lưu thành trạng thái riêng. */
export function useTaskStore() {
  const repository = useRepository();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [trashTasks, setTrashTasks] = useState<TrashedTask[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<StoreError | null>(null);
  const [enqueue] = useState(createQueue);

  const loadAll = useCallback(
    () =>
      enqueue(async () => {
        try {
          const rows = (await repository.list("tasks", { includeDeleted: true })) as TaskEntity[];
          setTasks(rows.filter((row) => row.deletedAt === null).map(taskFromEntity));
          setTrashTasks(
            rows
              .filter((row): row is TaskEntity & { deletedAt: number } => row.deletedAt !== null)
              .map((row) => ({ ...taskFromEntity(row), deletedAt: row.deletedAt })),
          );
        } catch (reason) {
          setError({ message: errorMessage(reason, "Không tải được Task cục bộ.") });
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

  const persist = useCallback(
    (task: Task) => {
      const now = task.updatedAt ?? Date.now();
      return repository.put("tasks", taskToEntity(task, now, task.createdAt));
    },
    [repository],
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      const current = tasks.find((task) => task.id === id);
      if (!current) return;
      const next: Task = { ...current, ...patch, updatedAt: Date.now() };
      assertValid(validateTask(next));
      setTasks((items) => items.map((task) => (task.id === id ? next : task)));
      enqueue(async () => {
        try {
          await persist(next);
        } catch (reason) {
          fail(reason, "Không lưu được Task cục bộ.");
        }
      });
    },
    [enqueue, fail, persist, tasks],
  );

  const save = useCallback(
    (input: TaskInput): string => {
      const now = Date.now();
      const existing = input.id ? tasks.find((task) => task.id === input.id) : undefined;
      const id = input.id ?? tempId();
      const next: Task = {
        id,
        title: input.title.trim(),
        done: existing?.done ?? false,
        parentId: existing?.parentId ?? null,
        dueDate: input.dueDate,
        dueTime: input.dueDate ? input.dueTime : null,
        important: input.important,
        urgent: input.urgent,
        note: input.note,
        color: input.color ?? existing?.color ?? "blue",
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        completedAt: existing?.done ? (input.completedAt ?? existing.completedAt ?? now) : null,
        googleAccountEmail: input.googleAccountEmail === undefined
          ? (existing?.googleAccountEmail ?? null)
          : (input.googleAccountEmail?.trim() || null),
        googleTaskListId: existing?.googleTaskListId ?? null,
        googleTaskId: existing?.googleTaskId ?? null,
        googleEtag: existing?.googleEtag ?? null,
        googleUpdatedAt: existing?.googleUpdatedAt ?? null,
      };
      assertValid(validateTask(next));
      setTasks((items) => upsertLocal(items, id, next));
      enqueue(async () => {
        try {
          await persist(next);
        } catch (reason) {
          fail(reason, "Không lưu được Task cục bộ.");
        }
      });
      return id;
    },
    [enqueue, fail, persist, tasks],
  );

  const toggle = useCallback(
    (id: string) => {
      const current = tasks.find((task) => task.id === id);
      if (!current) return;
      const done = !current.done;
      updateTask(id, { done, completedAt: done ? Date.now() : null });
    },
    [tasks, updateTask],
  );

  const updateCompletedAt = useCallback(
    (id: string, completedAt: number) => updateTask(id, { completedAt }),
    [updateTask],
  );

  const setPriority = useCallback(
    (id: string, important: boolean, urgent: boolean) => updateTask(id, { important, urgent }),
    [updateTask],
  );

  const addSubtask = useCallback(
    (parentId: string, title: string) => {
      const trimmed = title.trim();
      const parent = tasks.find((task) => task.id === parentId);
      if (!trimmed || !parent || parent.parentId !== null) return;
      const now = Date.now();
      const subtask: Task = {
        id: tempId(),
        title: trimmed,
        done: false,
        parentId,
        dueDate: null,
        dueTime: null,
        important: false,
        urgent: false,
        note: "",
        color: "blue",
        googleAccountEmail: parent.googleAccountEmail ?? null,
        googleTaskListId: null,
        googleTaskId: null,
        googleEtag: null,
        googleUpdatedAt: null,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };
      setTasks((items) => [...items, subtask]);
      enqueue(async () => {
        try {
          await persist(subtask);
        } catch (reason) {
          fail(reason, "Không thêm được Task con.");
        }
      });
    },
    [enqueue, fail, persist, tasks],
  );

  const renameSubtask = useCallback(
    (id: string, title: string) => {
      const target = tasks.find((task) => task.id === id);
      const trimmed = title.trim();
      if (!target || target.parentId === null || !trimmed) return;
      updateTask(id, { title: trimmed });
    },
    [tasks, updateTask],
  );

  const remove = useCallback(
    (id: string) => {
      const removed = tasks.filter((task) => task.id === id || task.parentId === id);
      if (removed.length === 0) return;
      const deletedAt = Date.now();
      setTasks((items) => items.filter((task) => task.id !== id && task.parentId !== id));
      setTrashTasks((items) => [...removed.map((task) => ({ ...task, deletedAt })), ...items]);
      enqueue(async () => {
        try {
          for (const task of removed) await repository.softDelete("tasks", task.id, deletedAt);
        } catch (reason) {
          fail(reason, "Không xóa được Task cục bộ.");
        }
      });
    },
    [enqueue, fail, repository, tasks],
  );

  /** Đọc thẳng từ kho: nút "Hoàn tác" giữ bản hàm cũ, chưa thấy mục vừa vào Thùng rác. */
  const restoreTask = useCallback(
    (task: { id: string }) => {
      enqueue(async () => {
        try {
          const rows = (await repository.list("tasks", { includeDeleted: true })) as TaskEntity[];
          for (const row of tasksToRestore(rows, task.id)) await repository.restore("tasks", row.id);
          void loadAll();
        } catch (reason) {
          fail(reason, "Không khôi phục được Task cục bộ.");
        }
      });
    },
    [enqueue, fail, loadAll, repository],
  );

  const permanentDeleteTask = useCallback(
    (id: string) => {
      const removed = trashTasks.filter((task) => task.id === id || task.parentId === id);
      setTrashTasks((items) => items.filter((task) => !removed.some((item) => item.id === task.id)));
      enqueue(async () => {
        try {
          for (const task of removed) await repository.permanentDelete("tasks", task.id);
        } catch (reason) {
          fail(reason, "Không xóa vĩnh viễn được Task.");
        }
      });
    },
    [enqueue, fail, repository, trashTasks],
  );

  const removeAccountTasks = useCallback(
    (email: string) => {
      const removed = tasks.filter((task) => task.googleAccountEmail === email);
      if (removed.length === 0) return;
      setTasks((items) => items.filter((task) => task.googleAccountEmail !== email));
      enqueue(async () => {
        try {
          for (const task of removed) await repository.permanentDelete("tasks", task.id);
        } catch (reason) {
          fail(reason, "Không xóa được Task Google cục bộ.");
        }
      });
    },
    [enqueue, fail, repository, tasks],
  );

  return {
    tasks,
    trashTasks,
    ready,
    error,
    loadAll,
    save,
    toggle,
    updateCompletedAt,
    setPriority,
    addSubtask,
    renameSubtask,
    remove,
    restoreTask,
    permanentDeleteTask,
    removeAccountTasks,
  };
}

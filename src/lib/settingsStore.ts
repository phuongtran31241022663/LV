import { useCallback, useEffect, useState } from "react";
import type { SettingsEntity } from "../domain/entities";
import { useRepository } from "../data/RepositoryProvider";
import { errorMessage } from "./errors";
import { createQueue, type StoreError } from "./sync";
import type { ThemeMode } from "./theme";

export type DefaultView = "day" | "week" | "month" | "year" | "schedule";

export type AppSettings = {
  theme: ThemeMode;
  defaultView: DefaultView;
  weekStart: 0 | 1;
  showWeekend: boolean;
  use24h: boolean;
  showTaskLayer: boolean;
  defaultEventReminderMin: number | null;
  defaultAllDayReminderTime: string;
  defaultAccountEmail: string;
  linkedAccounts: { email: string; name: string; syncedAt: number }[];
  pinSalt: string | null;
  pinHash: string | null;
};

const SETTINGS_ID = "default";
const PLACEHOLDER_SETTINGS: AppSettings = {
  theme: "system",
  defaultView: "week",
  weekStart: 1,
  showWeekend: true,
  use24h: true,
  showTaskLayer: true,
  defaultEventReminderMin: 10,
  defaultAllDayReminderTime: "09:00",
  defaultAccountEmail: "",
  linkedAccounts: [],
  pinSalt: null,
  pinHash: null,
};

function settingsFromEntity(entity: SettingsEntity): AppSettings {
  return {
    theme: entity.theme ?? "system",
    defaultView: entity.defaultView,
    weekStart: entity.weekStart,
    showWeekend: entity.showWeekend,
    use24h: entity.use24h,
    showTaskLayer: entity.showTaskLayer,
    defaultEventReminderMin: entity.defaultEventReminderMin,
    defaultAllDayReminderTime: entity.defaultAllDayReminderTime,
    defaultAccountEmail: entity.defaultAccountEmail,
    linkedAccounts: entity.linkedAccounts,
    pinSalt: entity.pinSalt,
    pinHash: entity.pinHash,
  };
}

function settingsToEntity(settings: AppSettings, now: number, createdAt: number): SettingsEntity {
  return {
    id: SETTINGS_ID,
    ...settings,
    createdAt,
    updatedAt: now,
    deletedAt: null,
    theme: settings.theme,
    pinSalt: settings.pinSalt,
    pinHash: settings.pinHash,
  };
}

export function useSettingsStore() {
  const repository = useRepository();
  const [settings, setSettings] = useState<AppSettings>(PLACEHOLDER_SETTINGS);
  const [createdAt, setCreatedAt] = useState(Date.now);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<StoreError | null>(null);
  const [enqueue] = useState(createQueue);

  const loadAll = useCallback(
    () =>
      enqueue(async () => {
        try {
          const stored = await repository.get("settings", SETTINGS_ID);
          if (stored) {
            const value = settingsFromEntity(stored);
            setSettings(value);
            setCreatedAt(stored.createdAt);
          } else {
            const now = Date.now();
            await repository.put("settings", settingsToEntity(PLACEHOLDER_SETTINGS, now, now));
            setCreatedAt(now);
            setSettings(PLACEHOLDER_SETTINGS);
          }
        } catch (reason) {
          setError({ message: errorMessage(reason, "Không tải được cài đặt cục bộ.") });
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

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const next = { ...settings, ...patch };
      const now = Date.now();
      setSettings(next);
      enqueue(async () => {
        try {
          await repository.put("settings", settingsToEntity(next, now, createdAt));
        } catch (reason) {
          fail(reason, "Không lưu được cài đặt cục bộ.");
        }
      });
    },
    [createdAt, enqueue, fail, repository, settings],
  );

  const unlinkAccount = useCallback(
    (email: string) => {
      const nextAccounts = settings.linkedAccounts.filter((account) => account.email !== email);
      const nextDefault = settings.defaultAccountEmail === email ? (nextAccounts[0]?.email ?? "") : settings.defaultAccountEmail;
      updateSettings({ linkedAccounts: nextAccounts, defaultAccountEmail: nextDefault });
    },
    [settings, updateSettings],
  );

  return { settings, ready, error, loadAll, updateSettings, unlinkAccount };
}

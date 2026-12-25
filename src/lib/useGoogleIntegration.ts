import { useCallback, useEffect, useRef, useState } from "react";
import type { Repository } from "../data/Repository";
import { syncDrive } from "../data/driveSync";
import type { GoogleAccountEntity } from "../domain/entities";
import { onSessionEnd } from "./session";
import {
  clearGoogleAccessToken,
  fetchGoogleProfile,
  getGoogleAccessToken,
  isGoogleConfigured,
  requestGoogleAccessToken,
  revokeGoogleAccessToken,
} from "./googleAuth";
import { formatGoogleSyncResult, syncGoogleAccount } from "./googleSync";
import type { AppSettings } from "./settingsStore";

const GOOGLE_SYNC_INTERVAL_MS = 15 * 60 * 1000;

export type GoogleIntegrationState = {
  configured: boolean;
  busy: boolean;
  error: string | null;
  lastSyncAt: number | null;
  driveBusy: boolean;
  driveStatus: "idle" | "syncing" | "success" | "error";
  driveError: string | null;
  driveLastSyncAt: number | null;
};

type Options = {
  repository: Repository;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  unlinkAccount: (email: string) => void;
  reloadCalendar: () => Promise<unknown>;
  reloadTasks: () => Promise<unknown>;
  reloadActivity: () => Promise<unknown>;
  reloadSettings: () => Promise<unknown>;
  removeAccountCalendars: (email: string) => void;
  removeAccountTasks: (email: string) => void;
  announce: (message: string) => void;
};

function metadataId(profileSub: string): string {
  return `google-account:${encodeURIComponent(profileSub)}`;
}

function toLinkedAccount(email: string, name: string, syncedAt: number) {
  return { email, name, syncedAt };
}

export function useGoogleIntegration(options: Options): GoogleIntegrationState & {
  connect: () => void;
  sync: () => void;
  disconnect: (email: string) => void;
  driveSync: () => void;
} {
  const [state, setState] = useState<GoogleIntegrationState>({
    configured: isGoogleConfigured(),
    busy: false,
    error: null,
    lastSyncAt: null,
    driveBusy: false,
    driveStatus: "idle",
    driveError: null,
    driveLastSyncAt: null,
  });
  const driveBusyRef = useRef(false);

  const syncAccount = useCallback(
    async (email: string, interactive: boolean) => {
      let token = getGoogleAccessToken();
      if (!token && interactive) token = await requestGoogleAccessToken("select_account");
      if (!token) {
        setState((current) => ({ ...current, error: "Phiên Google đã hết hạn. Hãy bấm Liên kết lại để cấp quyền mới." }));
        return;
      }
      const storedAccounts = (await options.repository.list("googleAccounts")) as GoogleAccountEntity[];
      const account = storedAccounts.find((item) => item.email === email);
      if (!account) throw new Error("Không tìm thấy metadata tài khoản Google cục bộ.");
      const result = await syncGoogleAccount({ repository: options.repository, token, account });
      const syncedAt = Date.now();
      const currentLinked = options.settings.linkedAccounts;
      const nextAccounts = currentLinked.some((item) => item.email === email)
        ? currentLinked.map((item) => item.email === email ? { ...item, name: account.displayName, syncedAt } : item)
        : [...currentLinked, toLinkedAccount(email, account.displayName, syncedAt)];
      options.updateSettings({ linkedAccounts: nextAccounts, defaultAccountEmail: options.settings.defaultAccountEmail || email });
      await Promise.all([options.reloadCalendar(), options.reloadTasks()]);
      setState((current) => ({ ...current, error: null, lastSyncAt: syncedAt }));
      options.announce(formatGoogleSyncResult(result));
    },
    [options],
  );

  const connect = useCallback(() => {
    if (!isGoogleConfigured()) {
      setState((current) => ({ ...current, error: "Chưa cấu hình VITE_GOOGLE_CLIENT_ID." }));
      return;
    }
    setState((current) => ({ ...current, busy: true, error: null }));
    void (async () => {
      try {
        const token = await requestGoogleAccessToken("select_account");
        const profile = await fetchGoogleProfile(token);
        const now = Date.now();
        const existing = ((await options.repository.list("googleAccounts")) as GoogleAccountEntity[]).find(
          (item) => item.email === profile.email,
        );
        const account: GoogleAccountEntity = {
          id: existing?.id ?? metadataId(profile.sub),
          email: profile.email,
          displayName: profile.name?.trim() || profile.email,
          providerAccountId: profile.sub,
          lastAuthorizedAt: now,
          lastSyncAt: existing?.lastSyncAt ?? null,
          defaultCalendarId: existing?.defaultCalendarId ?? null,
          defaultTaskListId: existing?.defaultTaskListId ?? null,
          syncError: null,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          deletedAt: null,
        };
        await options.repository.put("googleAccounts", account);
        const linked = options.settings.linkedAccounts.filter((item) => item.email !== profile.email);
        options.updateSettings({
          linkedAccounts: [...linked, toLinkedAccount(profile.email, account.displayName, now)],
          defaultAccountEmail: options.settings.defaultAccountEmail || profile.email,
        });
        await syncAccount(profile.email, false);
      } catch (reason) {
        setState((current) => ({ ...current, error: reason instanceof Error ? reason.message : "Không liên kết được Google." }));
      } finally {
        setState((current) => ({ ...current, busy: false }));
      }
    })();
  }, [options, syncAccount]);

  const sync = useCallback(() => {
    const email = options.settings.defaultAccountEmail || options.settings.linkedAccounts[0]?.email;
    if (!email) {
      options.announce("Chưa có tài khoản Google được liên kết.");
      return;
    }
    setState((current) => ({ ...current, busy: true, error: null }));
    void syncAccount(email, true)
      .catch((reason) => setState((current) => ({ ...current, error: reason instanceof Error ? reason.message : "Không đồng bộ được Google." })))
      .finally(() => setState((current) => ({ ...current, busy: false })));
  }, [options, syncAccount]);

  const beginDriveSync = useCallback(
    (interactive: boolean) => {
      if (driveBusyRef.current) return;
      if (!interactive && (!getGoogleAccessToken() || (typeof navigator !== "undefined" && !navigator.onLine))) return;
      driveBusyRef.current = true;
      setState((current) => ({ ...current, driveBusy: true, driveStatus: "syncing", driveError: null }));
      void (async () => {
        try {
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            throw new Error("Đang ngoại tuyến. Đồng bộ Drive sẽ thử lại khi có mạng.");
          }
          if (!isGoogleConfigured()) throw new Error("Chưa cấu hình VITE_GOOGLE_CLIENT_ID.");
          const token = getGoogleAccessToken() ?? (interactive ? await requestGoogleAccessToken("select_account") : null);
          if (!token) throw new Error("Phiên Google đã hết hạn. Hãy cấp quyền lại để đồng bộ Drive.");
          await syncDrive(options.repository, token);
          await Promise.all([
            options.reloadCalendar(),
            options.reloadTasks(),
            options.reloadActivity(),
            options.reloadSettings(),
          ]);
          const syncedAt = Date.now();
          setState((current) => ({
            ...current,
            driveBusy: false,
            driveStatus: "success",
            driveError: null,
            driveLastSyncAt: syncedAt,
          }));
          options.announce("Đã đồng bộ dữ liệu giữa các thiết bị.");
        } catch (reason) {
          const message = reason instanceof Error ? reason.message : "Không đồng bộ được dữ liệu qua Drive.";
          setState((current) => ({ ...current, driveBusy: false, driveStatus: "error", driveError: message }));
        } finally {
          driveBusyRef.current = false;
        }
      })();
    },
    [options],
  );

  const driveSync = useCallback(() => beginDriveSync(true), [beginDriveSync]);

  // Drive sync is app-open only. Automatic retries never open an OAuth prompt.
  useEffect(() => {
    beginDriveSync(false);
    const timer = window.setInterval(() => beginDriveSync(false), GOOGLE_SYNC_INTERVAL_MS);
    return () => window.clearInterval(timer);
    // The repository and lifecycle are established on mount; manual sync uses the current callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = useCallback(
    (email: string) => {
      setState((current) => ({ ...current, busy: true, error: null }));
      void (async () => {
        try {
          const accounts = (await options.repository.list("googleAccounts")) as GoogleAccountEntity[];
          const account = accounts.find((item) => item.email === email);
          await revokeGoogleAccessToken();
          options.removeAccountCalendars(email);
          options.removeAccountTasks(email);
          if (account) await options.repository.permanentDelete("googleAccounts", account.id);
          options.unlinkAccount(email);
          await Promise.all([options.reloadCalendar(), options.reloadTasks()]);
          options.announce(`Đã ngắt liên kết ${email} và xóa dữ liệu Google cục bộ.`);
        } catch (reason) {
          setState((current) => ({ ...current, error: reason instanceof Error ? reason.message : "Không ngắt được tài khoản Google." }));
        } finally {
          setState((current) => ({ ...current, busy: false }));
        }
      })();
    },
    [options],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      const email = options.settings.defaultAccountEmail || options.settings.linkedAccounts[0]?.email;
      if (!email || !getGoogleAccessToken()) return;
      void syncAccount(email, false).catch((reason) => {
        setState((current) => ({ ...current, error: reason instanceof Error ? reason.message : "Tự động đồng bộ Google thất bại." }));
      });
    }, GOOGLE_SYNC_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [options.settings.defaultAccountEmail, options.settings.linkedAccounts, syncAccount]);

  useEffect(() => onSessionEnd(clearGoogleAccessToken), []);

  return { ...state, connect, sync, disconnect, driveSync };
}

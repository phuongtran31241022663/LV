import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LOCAL_SESSION_STORAGE_KEY,
  LOCAL_SESSION_TTL_MS,
  clearLocalSession,
  createLocalSession,
  hasValidLocalSession,
  lockSession,
  onSessionEnd,
  readLocalSession,
} from "./session";

describe("local PIN session token", () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", mockLocalStorage);
  });

  it("cấp mã phiên ngẫu nhiên hợp lệ trong 7 ngày", () => {
    const t0 = 1_700_000_000_000;
    const session = createLocalSession(t0);
    expect(session).not.toBeNull();
    expect(session!.token).toMatch(/^[0-9a-f]{64}$/);
    expect(session!.expiresAt).toBe(t0 + LOCAL_SESSION_TTL_MS);
    expect(hasValidLocalSession(t0 + 1000)).toBe(true);
    expect(readLocalSession(t0 + LOCAL_SESSION_TTL_MS - 1)?.token).toBe(session!.token);
  });

  it("tự xóa mã phiên khi hết hạn", () => {
    const t0 = 1_700_000_000_000;
    createLocalSession(t0);
    expect(hasValidLocalSession(t0 + LOCAL_SESSION_TTL_MS)).toBe(false);
    expect(store.get(LOCAL_SESSION_STORAGE_KEY)).toBeUndefined();
  });

  it("tự dọn dữ liệu phiên bị hỏng hoặc mã quá ngắn", () => {
    store.set(LOCAL_SESSION_STORAGE_KEY, "{not-json");
    expect(hasValidLocalSession(1000)).toBe(false);
    expect(store.get(LOCAL_SESSION_STORAGE_KEY)).toBeUndefined();

    store.set(LOCAL_SESSION_STORAGE_KEY, JSON.stringify({ token: "short", expiresAt: 999999 }));
    expect(hasValidLocalSession(1000)).toBe(false);
    expect(store.get(LOCAL_SESSION_STORAGE_KEY)).toBeUndefined();
  });

  it("lockSession xóa mã phiên và phát sự kiện khóa ứng dụng", () => {
    createLocalSession(1000);
    const listener = vi.fn();
    const unsubscribe = onSessionEnd(listener);

    lockSession();
    unsubscribe();

    expect(hasValidLocalSession(1000)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("clearLocalSession chỉ xóa mã phiên", () => {
    createLocalSession(1000);
    clearLocalSession();
    expect(hasValidLocalSession(1000)).toBe(false);
  });
});

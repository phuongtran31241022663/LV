const sessionEndListeners = new Set<() => void>();

export const LOCAL_SESSION_STORAGE_KEY = "lichviet.pinSession";
export const LOCAL_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type LocalSessionRecord = {
  /** Mã phiên ngẫu nhiên (không phải PIN, không phải token Google). */
  token: string;
  expiresAt: number;
};

function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function getStorage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function createLocalSession(now = Date.now(), ttlMs = LOCAL_SESSION_TTL_MS): LocalSessionRecord | null {
  const storage = getStorage();
  if (!storage) return null;
  const record: LocalSessionRecord = {
    token: generateSessionToken(),
    expiresAt: now + ttlMs,
  };
  try {
    storage.setItem(LOCAL_SESSION_STORAGE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function readLocalSession(now = Date.now()): LocalSessionRecord | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(LOCAL_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LocalSessionRecord>;
    if (
      typeof parsed.token === "string" &&
      parsed.token.length >= 32 &&
      typeof parsed.expiresAt === "number" &&
      Number.isFinite(parsed.expiresAt) &&
      parsed.expiresAt > now
    ) {
      return { token: parsed.token, expiresAt: parsed.expiresAt };
    }
  } catch {
    // Dữ liệu hỏng sẽ được dọn ngay bên dưới.
  }
  storage.removeItem(LOCAL_SESSION_STORAGE_KEY);
  return null;
}

export function hasValidLocalSession(now = Date.now()): boolean {
  return readLocalSession(now) !== null;
}

export function clearLocalSession(): void {
  getStorage()?.removeItem(LOCAL_SESSION_STORAGE_KEY);
}

export function onSessionEnd(listener: () => void): () => void {
  sessionEndListeners.add(listener);
  return () => sessionEndListeners.delete(listener);
}

export function emitSessionEnd(): void {
  for (const listener of sessionEndListeners) listener();
}

export function lockSession(): void {
  clearLocalSession();
  emitSessionEnd();
}

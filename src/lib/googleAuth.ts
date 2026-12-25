/**
 * Google Identity Services Token model for the static app.
 *
 * The access token intentionally lives only in this module's memory. It is
 * never written to IndexedDB, localStorage, sessionStorage or a backup file.
 */

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/tasks",
  "https://www.googleapis.com/auth/drive.appdata",
] as const;

const GOOGLE_SCRIPT_ID = "google-identity-services";
const TOKEN_SAFETY_WINDOW_MS = 60_000;

type GoogleTokenResponse = {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
};

type GoogleTokenClient = {
  requestAccessToken: (overrides?: { prompt?: "" | "consent" | "select_account" }) => void;
};

type GoogleOAuth2 = {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
  revoke: (token: string, callback: () => void) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2;
      };
    };
  }
}

export type GoogleAccessToken = {
  value: string;
  expiresAt: number;
  scope: string;
};

let tokenInMemory: GoogleAccessToken | null = null;
let scriptPromise: Promise<void> | null = null;

export function googleClientId(): string {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? "";
}

export function isGoogleConfigured(): boolean {
  return googleClientId().length > 0;
}

export function getGoogleAccessToken(): GoogleAccessToken | null {
  if (!tokenInMemory) return null;
  if (tokenInMemory.expiresAt <= Date.now() + TOKEN_SAFETY_WINDOW_MS) {
    tokenInMemory = null;
    return null;
  }
  return tokenInMemory;
}

export function clearGoogleAccessToken(): void {
  tokenInMemory = null;
}

function loadGoogleIdentityServices(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Không tải được Google Identity Services.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Không tải được Google Identity Services."));
    document.head.appendChild(script);
  }).catch((reason) => {
    scriptPromise = null;
    throw reason;
  });

  return scriptPromise;
}

export async function requestGoogleAccessToken(
  prompt: "consent" | "select_account" | "" = "consent",
): Promise<GoogleAccessToken> {
  const existing = prompt === "" ? getGoogleAccessToken() : null;
  if (existing) return existing;
  const clientId = googleClientId();
  if (!clientId) throw new Error("Chưa cấu hình VITE_GOOGLE_CLIENT_ID.");

  await loadGoogleIdentityServices();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) throw new Error("Google Identity Services chưa sẵn sàng.");

  return new Promise<GoogleAccessToken>((resolve, reject) => {
    let settled = false;
    const finishError = (reason: Error) => {
      if (settled) return;
      settled = true;
      reject(reason);
    };
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPES.join(" "),
      callback: (response) => {
        if (response.error || !response.access_token) {
          finishError(new Error(response.error_description ?? response.error ?? "Google không cấp access token."));
          return;
        }
        const token: GoogleAccessToken = {
          value: response.access_token,
          expiresAt: Date.now() + Math.max(1, response.expires_in ?? 3600) * 1000,
          scope: response.scope ?? GOOGLE_SCOPES.join(" "),
        };
        tokenInMemory = token;
        settled = true;
        resolve(token);
      },
      error_callback: (error) => finishError(new Error(error.message ?? "Không hoàn tất được Google OAuth.")),
    });
    try {
      client.requestAccessToken({ prompt });
    } catch (reason) {
      finishError(reason instanceof Error ? reason : new Error("Không mở được cửa sổ cấp quyền Google."));
    }
  });
}

export async function revokeGoogleAccessToken(): Promise<void> {
  const token = tokenInMemory?.value;
  tokenInMemory = null;
  if (!token || !window.google?.accounts?.oauth2) return;
  await new Promise<void>((resolve) => {
    try {
      window.google?.accounts?.oauth2?.revoke(token, () => resolve());
    } catch {
      resolve();
    }
  });
}

/** Retry settings for Google API calls; `sleep` is replaceable so tests do not wait. */
export const googleRetryPolicy = {
  retries: 3,
  baseDelayMs: 500,
  maxDelayMs: 30_000,
  sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
};

const RATE_LIMIT_REASONS = new Set(["rateLimitExceeded", "userRateLimitExceeded"]);

function isRetryable(method: string, status: number, reason: string | undefined): boolean {
  if (status === 429) return true;
  if (status === 403) return reason !== undefined && RATE_LIMIT_REASONS.has(reason);
  // A POST that failed on the server may still have been applied; retrying it could duplicate an Event.
  return status >= 500 && status <= 504 && method !== "POST";
}

function retryDelayMs(response: Response, attempt: number): number {
  const retryAfter = Number(response.headers.get("Retry-After"));
  const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : googleRetryPolicy.baseDelayMs * 2 ** attempt + Math.random() * 250;
  return Math.min(delay, googleRetryPolicy.maxDelayMs);
}

export async function googleFetch<T>(token: GoogleAccessToken, input: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(input, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
        Authorization: `Bearer ${token.value}`,
      },
    });
    if (response.ok) {
      if (response.status === 204) return undefined as T;
      return (await response.json()) as T;
    }
    let message = `${response.status} ${response.statusText}`;
    let reason: string | undefined;
    try {
      const body = (await response.json()) as { error?: { message?: string; errors?: Array<{ reason?: string }> } };
      message = body.error?.message ?? message;
      reason = body.error?.errors?.[0]?.reason;
    } catch {
      // Keep the HTTP status when the response is not JSON.
    }
    if (attempt < googleRetryPolicy.retries && isRetryable(method, response.status, reason)) {
      await googleRetryPolicy.sleep(retryDelayMs(response, attempt));
      continue;
    }
    const error = new Error(message);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
}

export type GoogleProfile = {
  sub: string;
  email: string;
  name?: string;
};

export async function fetchGoogleProfile(token: GoogleAccessToken): Promise<GoogleProfile> {
  const profile = await googleFetch<GoogleProfile>(token, "https://www.googleapis.com/oauth2/v3/userinfo");
  if (!profile.email || !profile.sub) throw new Error("Google không trả về email tài khoản.");
  return profile;
}

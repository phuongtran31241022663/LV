import type { GoogleAccessToken } from "../lib/googleAuth";
import { googleRetryPolicy } from "../lib/googleAuth";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const SNAPSHOT_FILENAME = "lichviet-sync-v1.json";

export type DriveFile = {
  id: string;
  name: string;
  modifiedTime?: string;
  mimeType?: string;
};

type DriveFileList = {
  files?: DriveFile[];
  nextPageToken?: string;
};

const MAX_BODY_SIZE = 5 * 1024 * 1024;

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function findAppDataFile(
  token: GoogleAccessToken,
  filename: string
): Promise<{ file: DriveFile | null; duplicateCount: number }> {
  const q = encodeURIComponent(`name='${filename}'`);
  const url = `${DRIVE_API_BASE}/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`;
  const response = await googleFetchText(token, url);
  const data = JSON.parse(response) as DriveFileList;
  const files = data.files ?? [];

  if (files.length === 0) return { file: null, duplicateCount: 0 };
  if (files.length === 1) return { file: files[0], duplicateCount: 0 };

  const sorted = files.sort((a, b) => {
    const timeA = a.modifiedTime ? new Date(a.modifiedTime).getTime() : 0;
    const timeB = b.modifiedTime ? new Date(b.modifiedTime).getTime() : 0;
    return timeB - timeA;
  });
  return { file: sorted[0], duplicateCount: files.length - 1 };
}

export async function googleFetchText(token: GoogleAccessToken, input: string): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(input, {
      headers: { Authorization: `Bearer ${token.value}`, Accept: "*/*" },
    });
    if (response.ok) return response.text();

    let message = `${response.status} ${response.statusText}`;
    let reason: string | undefined;
    try {
      const body = (await response.json()) as { error?: { message?: string; errors?: Array<{ reason?: string }> } };
      message = body.error?.message ?? message;
      reason = body.error?.errors?.[0]?.reason;
    } catch {}
    const method = "GET";
    if (attempt < googleRetryPolicy.retries && isRetryable(method, response.status, reason)) {
      await delayMs(retryDelayMs(response, attempt));
      continue;
    }
    const error = new Error(message);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
}

function isRetryable(method: string, status: number, reason: string | undefined): boolean {
  if (status === 429) return true;
  if (status === 403) {
    const RATE_LIMIT_REASONS = new Set(["rateLimitExceeded", "userRateLimitExceeded"]);
    return reason !== undefined && RATE_LIMIT_REASONS.has(reason);
  }
  return status >= 500 && status <= 504 && method !== "POST";
}

function retryDelayMs(response: Response, attempt: number): number {
  const retryAfter = Number(response.headers.get("Retry-After"));
  const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt + Math.random() * 250;
  return Math.min(delay, 30_000);
}

export function downloadUrl(fileId: string): string {
  return `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`;
}

export async function downloadSnapshot(token: GoogleAccessToken, fileId: string): Promise<string> {
  const content = await googleFetchText(token, downloadUrl(fileId));
  if (content.length > MAX_BODY_SIZE) throw new Error("Tệp đồng bộ vượt quá giới hạn 5 MB.");
  return content;
}

async function createFile(token: GoogleAccessToken, filename: string, content: string): Promise<DriveFile> {
  const boundary = `lichviet_boundary_${Date.now()}`;
  const metadata = JSON.stringify({ name: filename, parents: ["appDataFolder"], mimeType: "application/json" });
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    content,
    `--${boundary}--`,
  ].join("\r\n");

  const url = `${DRIVE_API_BASE}/files?uploadType=multipart`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token.value}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!response.ok) {
    const error = new Error(`Drive create failed: ${response.status} ${response.statusText}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return (await response.json()) as DriveFile;
}

async function updateFile(token: GoogleAccessToken, fileId: string, filename: string, content: string): Promise<DriveFile> {
  const boundary = `lichviet_boundary_${Date.now()}`;
  const metadata = JSON.stringify({ name: filename });
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    content,
    `--${boundary}--`,
  ].join("\r\n");

  const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart`;
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token.value}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!response.ok) {
    const error = new Error(`Drive update failed: ${response.status} ${response.statusText}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return (await response.json()) as DriveFile;
}

export async function uploadSnapshot(
  token: GoogleAccessToken,
  filename: string,
  content: string,
  existingFileId?: string
): Promise<DriveFile> {
  if (content.length > MAX_BODY_SIZE) throw new Error("Nội dung đồng bộ vượt quá giới hạn 5 MB.");
  if (existingFileId) return updateFile(token, existingFileId, filename, content);
  return createFile(token, filename, content);
}
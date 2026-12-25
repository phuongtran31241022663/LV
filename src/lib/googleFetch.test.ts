import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { googleFetch, googleRetryPolicy } from "./googleAuth";

const token = { value: "t", expiresAt: Date.now() + 3_600_000, scope: "" };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

function stubFetch(...responses: Response[]) {
  const queue = [...responses];
  const fn = vi.fn(async () => queue.shift() ?? json({}, 200));
  vi.stubGlobal("fetch", fn);
  return fn;
}

const realSleep = googleRetryPolicy.sleep;
const sleep = vi.fn(async () => undefined);
beforeEach(() => {
  googleRetryPolicy.sleep = sleep;
  sleep.mockClear();
});
afterEach(() => {
  googleRetryPolicy.sleep = realSleep;
  vi.unstubAllGlobals();
});

describe("googleFetch retry", () => {
  it("retries a 429 and returns the later success", async () => {
    const fetchMock = stubFetch(json({ error: { message: "slow down" } }, 429), json({ ok: true }));
    await expect(googleFetch(token, "https://x/y")).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("waits for Retry-After when Google sends it", async () => {
    stubFetch(json({}, 429, { "Retry-After": "7" }), json({ ok: true }));
    await googleFetch(token, "https://x/y");
    expect(sleep).toHaveBeenCalledWith(7000);
  });

  it("retries a 403 rateLimitExceeded but not other 403s", async () => {
    stubFetch(json({ error: { errors: [{ reason: "rateLimitExceeded" }] } }, 403), json({ ok: 1 }));
    await expect(googleFetch(token, "https://x/y")).resolves.toEqual({ ok: 1 });
    const fetchMock = stubFetch(json({ error: { message: "forbidden", errors: [{ reason: "forbidden" }] } }, 403));
    await expect(googleFetch(token, "https://x/y")).rejects.toMatchObject({ status: 403, message: "forbidden" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a 503 on GET, gives up after the retry limit and keeps the status", async () => {
    const fetchMock = stubFetch(...Array.from({ length: 10 }, () => json({ error: { message: "down" } }, 503)));
    await expect(googleFetch(token, "https://x/y")).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(googleRetryPolicy.retries + 1);
  });

  it("does not retry a 503 on POST (it could create a duplicate)", async () => {
    const fetchMock = stubFetch(json({}, 503), json({ ok: true }));
    await expect(googleFetch(token, "https://x/y", { method: "POST", body: "{}" })).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry client errors such as 404 or 410", async () => {
    const fetchMock = stubFetch(json({}, 410));
    await expect(googleFetch(token, "https://x/y", { method: "DELETE" })).rejects.toMatchObject({ status: 410 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";
import { clearGoogleAccessToken, getGoogleAccessToken } from "./googleAuth";

describe("Google token memory", () => {
  it("does not expose a token before an OAuth callback", () => {
    clearGoogleAccessToken();
    expect(getGoogleAccessToken()).toBeNull();
  });
});

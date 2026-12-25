import { describe, expect, it } from "vitest";
import { NO_LOCKOUT, PIN_LOCK_MS, lockSecondsLeft, registerPinFailure } from "./pinLockout";

describe("pin lockout", () => {
  it("counts failures and locks on the 5th", () => {
    let state = NO_LOCKOUT;
    for (let i = 1; i <= 4; i += 1) {
      state = registerPinFailure(state, 1000);
      expect(state.failed).toBe(i);
      expect(lockSecondsLeft(state, 1000)).toBe(0);
    }
    state = registerPinFailure(state, 1000);
    expect(state.failed).toBe(5);
    expect(state.lockedUntil).toBe(1000 + PIN_LOCK_MS);
    expect(lockSecondsLeft(state, 1000)).toBe(30);
  });

  it("reports the remaining seconds and unlocks when time passes", () => {
    const locked = { failed: 5, lockedUntil: 31_000 };
    expect(lockSecondsLeft(locked, 20_500)).toBe(11);
    expect(lockSecondsLeft(locked, 31_000)).toBe(0);
  });

  it("locks again right away on a wrong PIN after the lock expired", () => {
    const state = registerPinFailure({ failed: 5, lockedUntil: 31_000 }, 40_000);
    expect(state.lockedUntil).toBe(40_000 + PIN_LOCK_MS);
  });
});

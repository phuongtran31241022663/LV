import { readStored, writeStored } from "./storage";

export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MS = 30_000;
const KEY = "lichviet.pinLockout";

export type PinLockout = { failed: number; lockedUntil: number };

export const NO_LOCKOUT: PinLockout = { failed: 0, lockedUntil: 0 };

/** Wrong-PIN counter that survives a page reload, so reloading is not a way to reset it. */
export function loadPinLockout(): PinLockout {
  const stored = readStored<Partial<PinLockout>>(KEY, NO_LOCKOUT);
  const failed = Number.isFinite(stored.failed) ? Math.max(0, Math.floor(stored.failed as number)) : 0;
  const lockedUntil = Number.isFinite(stored.lockedUntil) ? Math.max(0, stored.lockedUntil as number) : 0;
  return { failed, lockedUntil };
}

export function savePinLockout(state: PinLockout): void {
  writeStored(KEY, state);
}

/** Seconds left on the lock, 0 when not locked. */
export function lockSecondsLeft(state: PinLockout, now: number): number {
  return state.lockedUntil > now ? Math.ceil((state.lockedUntil - now) / 1000) : 0;
}

export function registerPinFailure(state: PinLockout, now: number): PinLockout {
  const failed = state.failed + 1;
  return failed >= PIN_MAX_ATTEMPTS ? { failed, lockedUntil: now + PIN_LOCK_MS } : { failed, lockedUntil: state.lockedUntil };
}

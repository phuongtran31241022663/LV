import { NO_LOCKOUT, PIN_MAX_ATTEMPTS, loadPinLockout, lockSecondsLeft, registerPinFailure, savePinLockout } from "../lib/pinLockout";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { SettingsEntity } from "../domain/entities";
import { useRepository } from "../data/RepositoryProvider";
import { createLocalSession, hasValidLocalSession, onSessionEnd } from "../lib/session";

type Phase = "checking" | "setup" | "locked" | "unlocked" | "error";
const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 12;
const PBKDF2_ITERATIONS = 120_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function derivePinHash(pin: string, salt: Uint8Array): Promise<string> {
  if (!crypto.subtle) throw new Error("Trình duyệt không hỗ trợ mã hóa PIN an toàn.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

function defaultSettings(now: number): SettingsEntity {
  return {
    id: "default",
    defaultView: "week",
    weekStart: 1,
    showWeekend: true,
    use24h: true,
    showTaskLayer: true,
    theme: "system",
    defaultEventReminderMin: 10,
    defaultAllDayReminderTime: "09:00",
    defaultAccountEmail: "",
    linkedAccounts: [],
    pinSalt: null,
    pinHash: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export function LoginGate({ children }: { children: ReactNode }) {
  const repository = useRepository();
  const [phase, setPhase] = useState<Phase>("checking");
  const [settings, setSettings] = useState<SettingsEntity | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const stored = await repository.get("settings", "default");
      setSettings(stored);
      if (stored?.pinHash && stored.pinSalt) {
        setPhase(hasValidLocalSession() ? "unlocked" : "locked");
      } else {
        setPhase("setup");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không đọc được cài đặt PIN.");
      setPhase("error");
    }
  }, [repository]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => onSessionEnd(() => setPhase(settings?.pinHash ? "locked" : "setup")), [settings?.pinHash]);

  if (phase === "unlocked") return children;
  if (phase === "checking") return <CenteredMessage text="Đang kiểm tra PIN cục bộ..." />;
  if (phase === "error") return <CenteredMessage text={error} />;

  return (
    <PinForm
      setup={phase === "setup"}
      onUnlock={async (pin) => {
        if (!settings?.pinHash || !settings.pinSalt) return false;
        return (await derivePinHash(pin, base64ToBytes(settings.pinSalt))) === settings.pinHash;
      }}
      onSetup={async (pin) => {
        const now = Date.now();
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const next: SettingsEntity = {
          ...(settings ?? defaultSettings(now)),
          pinSalt: bytesToBase64(salt),
          pinHash: await derivePinHash(pin, salt),
          updatedAt: now,
        };
        await repository.put("settings", next);
        setSettings(next);
      }}
      onSuccess={() => {
        createLocalSession();
        setPhase("unlocked");
      }}
    />
  );
}

function CenteredMessage({ text }: { text: string }) {
  return <div className="flex h-dvh items-center justify-center bg-app p-4 text-sm text-fg-muted">{text}</div>;
}

function PinForm({
  setup,
  onUnlock,
  onSetup,
  onSuccess,
}: {
  setup: boolean;
  onUnlock: (pin: string) => Promise<boolean>;
  onSetup: (pin: string) => Promise<void>;
  onSuccess: () => void;
}) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [lockout, setLockout] = useState(loadPinLockout);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const secondsLeft = lockSecondsLeft(lockout, Date.now());
    if (!setup && secondsLeft > 0) {
      setMessage(`Bạn đã thử sai quá nhiều lần. Vui lòng đợi ${secondsLeft} giây.`);
      return;
    }
    if (!/^\d+$/.test(pin) || pin.length < PIN_MIN_LENGTH || pin.length > PIN_MAX_LENGTH) {
      setMessage(`PIN phải gồm ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} chữ số.`);
      return;
    }
    if (setup && pin !== confirm) {
      setMessage("Hai lần nhập PIN chưa giống nhau.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (setup) await onSetup(pin);
      else if (!(await onUnlock(pin))) {
        const next = registerPinFailure(lockout, Date.now());
        setLockout(next);
        savePinLockout(next);
        if (next.failed >= PIN_MAX_ATTEMPTS) {
          setMessage(`Bạn đã thử sai ${PIN_MAX_ATTEMPTS} lần. Thử lại sau ${lockSecondsLeft(next, Date.now())} giây.`);
        } else {
          setMessage(`PIN không đúng. Còn ${PIN_MAX_ATTEMPTS - next.failed} lần thử.`);
        }
        setBusy(false);
        return;
      }
      setLockout(NO_LOCKOUT);
      savePinLockout(NO_LOCKOUT);
      onSuccess();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Không lưu được PIN.");
      setBusy(false);
    }
  }

  return (
    <div className="flex h-dvh items-center justify-center bg-app p-4 text-fg">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[8px] border border-line bg-panel p-6 shadow-xs">
        <h1 className="font-display text-2xl font-bold text-fg">Lịch Việt</h1>
        <p id="pin-hint" className="text-sm text-fg-muted">
          {setup
            ? "Tạo PIN để bảo vệ dữ liệu trên thiết bị này. Dùng từ 4 đến 12 chữ số."
            : "Nhập PIN gồm 4 đến 12 chữ số để mở ứng dụng."}
        </p>
        <label className="block text-sm font-medium text-fg">
          PIN
          <input type="password" inputMode="numeric" maxLength={PIN_MAX_LENGTH} aria-describedby="pin-hint" autoComplete={setup ? "new-password" : "current-password"} autoFocus value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} className="mt-1 h-10 w-full rounded-[8px] border border-line-control bg-app px-3 font-sans tracking-[0.3em] text-fg" />
        </label>
        {setup && (
          <label className="block text-sm font-medium text-fg">
            Nhập lại PIN
            <input type="password" inputMode="numeric" maxLength={PIN_MAX_LENGTH} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value.replace(/\D/g, ""))} className="mt-1 h-10 w-full rounded-[8px] border border-line-control bg-app px-3 font-sans tracking-[0.3em] text-fg" />
          </label>
        )}
        {message && <p role="alert" className="text-sm font-medium text-alert">{message}</p>}
        <button type="submit" disabled={busy} className="h-10 w-full rounded-[8px] bg-action text-sm font-semibold text-on-action hover:bg-action-hover disabled:opacity-45">
          {busy ? "Đang xử lý..." : setup ? "Tạo PIN và mở ứng dụng" : "Mở ứng dụng"}
        </button>
        <p className="text-center text-xs text-fg-subtle">
          Thiết bị này sẽ cấp mã phiên cục bộ trong 7 ngày để bạn không phải nhập lại PIN mỗi lần mở. Chọn <strong>Cài đặt → Đăng xuất</strong> để khóa ngay.
        </p>
      </form>
    </div>
  );
}

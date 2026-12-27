// Đăng ký service worker để mở lại app khi mất mạng (ADR 008).
// Bản mới không tự tải lại trang giữa lúc đang sửa: báo qua listener để người dùng bấm cập nhật.

import { registerSW } from "virtual:pwa-register";

type UpdateListener = (ready: boolean) => void;

let updateReady = false;
let triggerUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null;
let initialized = false;
const listeners = new Set<UpdateListener>();

function notify() {
  for (const listener of listeners) listener(updateReady);
}

export function subscribePwaUpdate(listener: UpdateListener): () => void {
  listeners.add(listener);
  listener(updateReady);
  return () => {
    listeners.delete(listener);
  };
}

export function applyPwaUpdate(): void {
  if (triggerUpdate) void triggerUpdate(true);
}

export function dismissPwaUpdate(): void {
  updateReady = false;
  notify();
}

export function registerServiceWorker(): void {
  if (initialized || !import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  initialized = true;

  let registration: ServiceWorkerRegistration | undefined;

  triggerUpdate = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true;
      notify();
    },
    onRegisteredSW(_swUrl, reg) {
      registration = reg;
    },
  });

  // Khi quay lại app trên điện thoại/PWA, chủ động kiểm tra bản mới thay vì chờ cache mặc định.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && registration) {
      void registration.update().catch(() => {});
    }
  });
}

// Đăng ký service worker để mở lại app khi mất mạng (ADR 008).
// Bản mới được tải ngầm nhưng chỉ dùng từ lần mở app sau, không tải lại trang giữa lúc đang sửa.

import { registerSW } from "virtual:pwa-register";

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  registerSW({ immediate: true });
}

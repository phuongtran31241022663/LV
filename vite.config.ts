import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Bản mới không tự tải lại trang giữa lúc đang sửa: nó chờ đến lần mở app sau (ADR 008).
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["favicon.svg", "icon-192.svg", "icon-512.svg", "icon-maskable-512.svg"],
      manifest: {
        name: "Lịch Việt",
        short_name: "Lịch Việt",
        description: "Lịch, công việc, hoạt động và đếm ngược, lưu ngay trên thiết bị của bạn.",
        lang: "vi",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#5645d4",
        icons: [
          { src: "icon-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
          { src: "icon-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" },
          { src: "icon-maskable-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "maskable" },
        ],
      },
      workbox: {
        // Chỉ woff2: trình duyệt hiện hành đều hỗ trợ, tránh lưu trùng bản woff.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { LoginGate } from "./components/LoginGate";
import { UpdateBanner } from "./components/UpdateBanner";
import { RepositoryProvider } from "./data/RepositoryProvider";
import { applyTheme, readThemeMode } from "./lib/theme";
import { registerServiceWorker } from "./lib/pwa";
import "./index.css";

applyTheme(readThemeMode());
registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <UpdateBanner />
    <RepositoryProvider>
      <LoginGate>
        <App />
      </LoginGate>
    </RepositoryProvider>
  </StrictMode>,
);

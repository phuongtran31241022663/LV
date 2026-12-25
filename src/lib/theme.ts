import { readStored, writeStored } from "./storage";

export type ThemeMode = "system" | "light" | "dark";

const THEME_KEY = "lichviet.theme";

export function readThemeMode(): ThemeMode {
  const saved = readStored<string>(THEME_KEY, "system");
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
}

export function saveThemeMode(mode: ThemeMode): void {
  writeStored(THEME_KEY, mode);
}

export function nextThemeMode(mode: ThemeMode): ThemeMode {
  if (mode === "system") return "light";
  if (mode === "light") return "dark";
  return "system";
}

export function resolveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "light" || mode === "dark") return mode;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = resolveTheme(mode);
}

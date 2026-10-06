export type Theme = "light" | "dark";

const STORAGE_KEY = "pogues-vtl-theme";

export function readTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(STORAGE_KEY, theme);
}

export function monacoTheme(theme: Theme): "amethyste-light" | "amethyste-dark" {
  return theme === "dark" ? "amethyste-dark" : "amethyste-light";
}

"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const storageKey = "drive-theme";
const themeListeners = new Set<() => void>();
let currentTheme: Theme =
  typeof window === "undefined" ? "light" : getPreferredTheme();

function getPreferredTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  const stored = window.localStorage.getItem(storageKey);
  if (stored === "light" || stored === "dark") {
    return stored;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("drive-dark", theme === "dark");
  root.style.colorScheme = theme;
  document.body?.classList.toggle("drive-dark", theme === "dark");
}

function subscribe(listener: () => void) {
  themeListeners.add(listener);

  return () => {
    themeListeners.delete(listener);
  };
}

function setTheme(theme: Theme) {
  currentTheme = theme;
  window.localStorage.setItem(storageKey, theme);
  applyTheme(theme);
  themeListeners.forEach((listener) => listener());
}

function getSnapshot() {
  return currentTheme;
}

function getServerSnapshot() {
  return "light" as Theme;
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function handleToggle() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  }

  return (
    <button
      aria-label={theme === "dark" ? "White mode aktivieren" : "Dark mode aktivieren"}
      aria-pressed={theme === "dark"}
      className="theme-toggle"
      onClick={handleToggle}
      type="button"
    >
      <span className="theme-toggle-copy">
        <strong>{theme === "dark" ? "Dark mode" : "White mode"}</strong>
        <small>{theme === "dark" ? "Dunkel" : "Hell"}</small>
      </span>
      <span className="theme-toggle-switch" aria-hidden="true">
        <span className="theme-toggle-thumb" />
      </span>
    </button>
  );
}

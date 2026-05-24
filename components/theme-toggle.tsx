"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const storageKey = "drive-theme";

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

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof document !== "undefined" && document.documentElement.classList.contains("drive-dark")) {
      return "dark";
    }

    return getPreferredTheme();
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function handleToggle() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem(storageKey, nextTheme);
    applyTheme(nextTheme);
  }

  return (
    <button
      aria-label={theme === "dark" ? "White mode aktivieren" : "Dark mode aktivieren"}
      aria-pressed={theme === "dark"}
      className="theme-toggle"
      suppressHydrationWarning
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

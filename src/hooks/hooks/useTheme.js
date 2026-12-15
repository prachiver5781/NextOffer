// Custom hook for Light Mode and Dark Mode switching
// Sets the data-theme attribute on document root element

import { useState, useEffect, useCallback } from "react";

const THEME_STORAGE_KEY = "nextoffer_theme";

function getLegacySystemFallback() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function normalizeThemePreference(raw) {
  if (raw === "light" || raw === "dark") return raw;
  // Safely migrate any previously saved "system" preference to an explicit mode
  if (raw === "system") return getLegacySystemFallback();
  return "dark";
}

export function useTheme() {
  const [themePreference, setThemePreferenceState] = useState(() => {
    try {
      return normalizeThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themePreference);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      /* storage may be unavailable */
    }
  }, [themePreference]);

  const setThemePreference = useCallback((nextPref) => {
    setThemePreferenceState(normalizeThemePreference(nextPref));
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return [themePreference, toggleTheme, themePreference, setThemePreference];
}

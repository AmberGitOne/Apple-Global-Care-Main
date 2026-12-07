"use client";

import { useCallback, useEffect, useState } from "react";

export type ThemeKey = "deep" | "ocean" | "coral" | "pure";

const THEME_STORAGE_KEY = "aglc-theme";

/**
 * Mirrors the legacy runtime's theme state (data-theme attribute on <html>,
 * persisted to localStorage) into React, so React-driven UI (if any) can react
 * to theme changes triggered by the ported vanilla-JS click handler.
 */
export function useCrmTheme() {
  // Lazy initializer: reads localStorage exactly once, synchronously, during
  // the first render — avoids the "setState inside an effect" cascading-render
  // pattern while still picking up any previously-persisted theme immediately.
  const [theme, setThemeState] = useState<ThemeKey>(() => {
    if (typeof window === "undefined") return "deep";
    return (window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeKey) || "deep";
  });

  useEffect(() => {
    window.__onThemeChange = (next: string) => {
      setThemeState(next as ThemeKey);
    };
    return () => {
      delete window.__onThemeChange;
    };
  }, []);

  const setTheme = useCallback((next: ThemeKey) => {
    const btn = document.querySelector<HTMLButtonElement>(`.sw[data-theme="${next}"]`);
    btn?.click();
  }, []);

  return { theme, setTheme };
}

declare global {
  interface Window {
    __onThemeChange?: (theme: string) => void;
  }
}

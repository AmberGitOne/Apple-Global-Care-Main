"use client";

import { useEffect, useState } from "react";

const ROLE_STORAGE_KEY = "aglc-role";

/**
 * Mirrors the legacy runtime's active role ("View as") into React state, so
 * React components (e.g. a custom header) can read the current role without
 * touching the DOM directly.
 */
export function useCrmRole() {
  // Lazy initializer: reads localStorage exactly once, synchronously, during
  // the first render — avoids the "setState inside an effect" cascading-render
  // pattern while still picking up any previously-persisted role immediately.
  const [role, setRoleState] = useState<string>(() => {
    if (typeof window === "undefined") return "admin";
    return window.localStorage.getItem(ROLE_STORAGE_KEY) || "admin";
  });

  useEffect(() => {
    window.__onRoleChange = (next: string) => {
      setRoleState(next);
    };
    return () => {
      delete window.__onRoleChange;
    };
  }, []);

  const setRole = (next: string) => {
    const select = document.getElementById("viewas") as HTMLSelectElement | null;
    if (select) {
      select.value = next;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  return { role, setRole };
}

declare global {
  interface Window {
    __onRoleChange?: (role: string) => void;
    __ROLE?: string;
  }
}

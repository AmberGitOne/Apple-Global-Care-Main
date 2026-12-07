"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ScreenKey } from "@/lib/screens-data";

/**
 * Bridges the legacy in-DOM router (installLegacyRouter's `show(key)`, driven by
 * clicks on any [data-go] element) with the Next.js App Router, so every one of the
 * 77 screens gets a real, shareable, bookmarkable, back/forward-capable URL
 * (e.g. /command, /tickets, /payroll) while the original instant, no-reload
 * screen-switching behaviour (toggling `hidden` on <section class="screen">) is
 * preserved exactly as-is for speed.
 *
 * Takes no props: the initial screen is derived from the current URL on first
 * render. This keeps the hook (and AppShell, which calls it) fully independent
 * of any route param, which is required for AppShell to live in a layout that
 * sits *above* the [screen] dynamic segment — see components/shell/AppShell.tsx
 * and app/(crm)/layout.tsx for why that placement matters.
 */
export function useCrmNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [screen, setScreen] = useState<ScreenKey>(
    () => (pathname.slice(1) || "command") as ScreenKey,
  );
  const skipNextPush = useRef(false);

  useEffect(() => {
    window.__onNavigate = (key: string) => {
      setScreen(key as ScreenKey);
      if (skipNextPush.current) {
        skipNextPush.current = false;
        return;
      }
      const nextPath = `/${key}`;
      if (pathname !== nextPath) {
        router.push(nextPath, { scroll: false });
      }
    };
    return () => {
      delete window.__onNavigate;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Keep the legacy router's current screen in sync if the URL changes externally
  // (browser back/forward, a typed URL, or a Next <Link> navigation).
  useEffect(() => {
    const key = pathname.slice(1) || "command";
    if (key !== screen && window.__show) {
      skipNextPush.current = true;
      window.__show(key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const navigate = useCallback((key: ScreenKey) => {
    window.__show?.(key);
  }, []);

  return { screen, navigate };
}

declare global {
  interface Window {
    __show?: (key: string) => void;
    __onNavigate?: (key: string) => void;
    __crmInit?: (show: (key: string) => void) => void;
  }
}

"use client";

import { useEffect } from "react";
import RailContent from "./RailContent";
import TopbarContent from "./TopbarContent";
import FlowBarContent from "./FlowBarContent";
import MobileNavContent from "./MobileNavContent";
import ModalsContent from "./ModalsContent";
import ScreensHost from "./ScreensHost";
import AuthStatusBadge from "./AuthStatusBadge";
import { useCrmNavigation } from "@/hooks/useCrmNavigation";
import { useCrmRoleSync } from "@/hooks/useCrmRoleSync";

// Module-level (singleton, survives remounts) install promise — NOT a ref or
// local effect variable. This is deliberate: React 18 Strict Mode (dev only)
// double-invokes every effect (mount -> cleanup -> mount) to surface exactly
// the kind of bug a per-invocation "cancelled" flag + component ref causes
// here: the first invocation's cleanup would flip `cancelled`, so by the time
// the dynamic import() resolved it would skip installing the legacy runtime
// entirely — meaning the one document click listener that drives *every* nav
// click and *every* dropdown toggle never got attached in dev mode. Caching
// the promise at module scope means the install only ever starts once and
// always runs to completion, no matter how many times this effect fires.
let legacyInstallPromise: Promise<void> | null = null;

function ensureLegacyRuntimeInstalled(): Promise<void> {
  if (!legacyInstallPromise) {
    window.__initialScreen = typeof window !== "undefined" ? window.location.pathname.slice(1) || "command" : "command";
    legacyInstallPromise = (async () => {
      const [{ installLegacyRuntime }, { installLegacyRouter }] = await Promise.all([
        import("@/lib/legacy/runtime.js"),
        import("@/lib/legacy/router.js"),
      ]);
      // Order matches the original <script> tag order: runtime first (defines
      // window.__crmInit), then the router (calls window.__crmInit(show) once
      // it has shown the start screen).
      installLegacyRuntime();
      installLegacyRouter();
    })();
  }
  return legacyInstallPromise;
}

/**
 * The persistent application shell. Mirrors the original single-file app's exact
 * DOM structure:
 *   .app > .rail
 *         > .main > .top, .flowbar, .mobilenav, .content#content > 77x .screen
 *   + #toast / #docwrap siblings outside .app
 *
 * All 77 screens are mounted once, up front, and the legacy router shows/hides
 * them in place (as the original did) for instant, zero-flicker navigation. The
 * ported runtime scripts (business logic + router/theme/role) are installed
 * exactly once on mount, client-side only, so SSR output stays static/fast and
 * Core Web Vitals aren't hurt by blocking script execution.
 *
 * IMPORTANT: this component takes no props and must never read route params
 * (directly or via a parent that does). It is rendered from app/(crm)/layout.tsx,
 * a layout that sits *above* the [screen] dynamic segment specifically so that
 * navigating between screens never remounts it — see that layout's comment for
 * the full explanation of the remount bug this avoids.
 */
export default function AppShell() {
  useCrmNavigation();
  useCrmRoleSync();

  useEffect(() => {
    // No cleanup/cancellation here on purpose — see ensureLegacyRuntimeInstalled's
    // comment above. The singleton promise guard is what makes this safe to call
    // on every mount (including React Strict Mode's intentional double-invoke).
    void ensureLegacyRuntimeInstalled();
    // Intentionally mount-only: this installs the legacy runtime/router exactly
    // once (module-level singleton). The screen it should start on is read
    // directly from window.location inside ensureLegacyRuntimeInstalled, not
    // passed as a prop, since this component must stay prop-free (see above).
  }, []);

  return (
    <>
      <div className="app">
        <RailContent />
        <div className="main">
          <TopbarContent />
          <FlowBarContent />
          <MobileNavContent />
          <div className="content" id="content">
            <ScreensHost />
          </div>
        </div>
      </div>
      <ModalsContent />
      <AuthStatusBadge />
    </>
  );
}

declare global {
  interface Window {
    __initialScreen?: string;
  }
}

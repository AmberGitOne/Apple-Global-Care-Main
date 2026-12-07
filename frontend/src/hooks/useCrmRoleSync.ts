"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/providers/AuthProvider";
import type { Role } from "@/lib/api";

// The legacy demo's ROLES object (frontend/src/lib/legacy/router.js) is keyed
// by lowercase strings exactly matching the backend's Role enum values
// lowercased — e.g. Role.DSUPPORT -> "dsupport". This map exists purely for
// type-safety/documentation at the boundary; the transform itself is trivial.
const ROLE_TO_LEGACY_KEY: Record<Role, string> = {
  ADMIN: "admin",
  SBU: "sbu",
  DSALES: "dsales",
  DMKT: "dmkt",
  DDIGITAL: "ddigital",
  DDESIGN: "ddesign",
  DSUPPORT: "dsupport",
  DPROC: "dproc",
  DSHIP: "dship",
  DWH: "dwh",
  DSOURCE: "dsource",
  DPHARM: "dpharm",
  DQUAL: "dqual",
  DACCT: "dacct",
  DLEGAL: "dlegal",
  DIT: "dit",
  DADMIN: "dadmin",
};

/**
 * Makes the legacy nav/role system (which screens are visible, the "My desk"
 * home screen, the .me avatar/name/role caption) reflect the *real*
 * authenticated user's backend role (from their JWT), instead of only ever
 * being settable via the demo "View as" dropdown.
 *
 * Without this, logging in as e.g. a pharmacist (Role.DPHARM) still showed
 * the full admin nav and every screen — "View as" was a cosmetic filter with
 * no connection to who you actually authenticated as. Call this once from
 * AppShell; it re-applies the role every time `user` changes (login, session
 * restore, logout) by calling the legacy router's own `applyRole(key, jump)`,
 * exposed on `window.__applyRole` by the generator patch in
 * extracted/generate-legacy.js — so all of its existing nav-hiding,
 * dashboard-redirect and .me-rendering logic runs exactly as it does for the
 * "View as" dropdown, just driven by real auth instead.
 */
export function useCrmRoleSync() {
  const { user, isLoading } = useAuth();
  const appliedForUserId = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading || !user) return;
    // Only re-apply when the signed-in user actually changes (not on every
    // render) — applyRole(key, true) also force-navigates to that role's
    // home screen, which would be disruptive to call on unrelated re-renders.
    if (appliedForUserId.current === user.id) return;
    appliedForUserId.current = user.id;

    const legacyKey = ROLE_TO_LEGACY_KEY[user.role];
    const tryApply = () => {
      if (window.__applyRole) {
        window.__applyRole(legacyKey, true);
        // The "View as" preview dropdown is a genuinely useful tool for real
        // admins (lets them preview any other role's nav/dashboard without a
        // second account), but is misleading for everyone else — it would
        // otherwise let a non-admin flip the *visible* nav to another role's
        // view while their real JWT role (and every backend permission
        // check) stays exactly what it was. Hide it outside ADMIN so the
        // only person who can "view as" anyone is someone who can anyway.
        const vwrap = document.querySelector<HTMLElement>(".vwrap");
        if (vwrap) vwrap.style.display = user.role === "ADMIN" ? "" : "none";
      } else {
        // The legacy runtime installs asynchronously (dynamic import in
        // AppShell) and may not have run yet on a fast login redirect;
        // retry shortly rather than silently no-op-ing.
        setTimeout(tryApply, 50);
      }
    };
    tryApply();
  }, [user, isLoading]);
}

declare global {
  interface Window {
    __applyRole?: (key: string, jump?: boolean) => void;
  }
}

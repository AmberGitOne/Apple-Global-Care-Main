"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Gates every screen in the (crm) route group behind a real signed-in
 * session. Before this existed, any of the 77 screens (/command, /tickets,
 * /payroll, ...) could be opened directly with no session at all — the real
 * JWT auth (login/register/refresh/me) was fully wired up, but nothing in
 * the frontend actually *required* it; the legacy demo UI rendered happily
 * regardless of whether `useAuth().isAuthenticated` was true.
 *
 * Renders nothing (not even AppShell/the legacy runtime) until the initial
 * silent-refresh-from-storage in AuthProvider finishes, to avoid a flash of
 * the app before redirecting an actually-logged-out visitor. Once loading
 * finishes, redirects to /login (preserving the originally-requested path in
 * ?from=... so the login page can send the user back there) if there's no
 * authenticated user.
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const from = encodeURIComponent(pathname || "/command");
      router.replace(`/login?from=${from}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) return null;
  return <>{children}</>;
}

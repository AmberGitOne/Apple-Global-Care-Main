"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Small, independent indicator of the *real* signed-in backend session
 * (separate from the legacy demo's "View as" role switcher, which only
 * changes which nav items/screens are visible, not who you're authenticated
 * as). Shows "Sign in" when logged out, or the user's name + a working
 * Sign out button — wired to the real POST /auth/logout — when logged in.
 */
export default function AuthStatusBadge() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();

  if (isLoading) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 8,
        right: 12,
        zIndex: 80,
        display: "flex",
        alignItems: "center",
        gap: 8,
        background: "#fff",
        border: "1px solid #e2e7ee",
        borderRadius: 999,
        padding: "4px 6px 4px 12px",
        boxShadow: "0 4px 14px rgba(16,24,40,.08)",
        fontSize: 11.5,
      }}
    >
      {isAuthenticated ? (
        <>
          <span style={{ color: "#55637a" }}>
            Signed in as <b style={{ color: "#0f1b2a" }}>{user?.name}</b>
          </span>
          <button
            type="button"
            className="btn sm"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            Sign out
          </button>
        </>
      ) : (
        <button type="button" className="btn sm pri" onClick={() => router.push("/login")}>
          Sign in
        </button>
      )}
    </div>
  );
}

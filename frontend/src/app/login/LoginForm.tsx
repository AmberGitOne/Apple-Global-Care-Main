"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Real sign-in form, wired to POST /api/v1/auth/login on the NestJS backend
 * via useAuth(). Demonstrates the end-to-end frontend ↔ backend auth flow:
 * submit → AuthProvider.login() → authApi.login() → http-client → backend →
 * tokens stored → GET /auth/me → redirect into the app.
 *
 * Honors `?from=/some/screen`, set by AuthGuard (components/shell/AuthGuard.tsx)
 * when it bounces an unauthenticated visitor off a protected screen — so
 * signing in sends them back to the screen they actually wanted, not always
 * to /command. Also redirects away immediately if the visitor is already
 * signed in (e.g. they manually navigate to /login with a live session).
 *
 * Styled with the ported CRM's own classes (.card, .fld, .btn) from crm.css,
 * so it looks native to the rest of the app rather than a generic Next.js form.
 */
export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading, error: authError } = useAuth();
  const [email, setEmail] = useState("admin@appleglobalcare.com");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const destination = searchParams.get("from") || "/command";

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace(destination);
  }, [isLoading, isAuthenticated, destination, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      router.push(destination);
    } catch {
      // authApi/AuthProvider already set `error`; nothing extra to do here.
    } finally {
      setSubmitting(false);
    }
  }

  const error = localError || authError;

  return (
    <div className="card" style={{ width: 360, maxWidth: "100%" }}>
      <div className="ch">
        <h2>Sign in</h2>
        <span className="sub">Apple Globalcare CRM</span>
      </div>
      <form onSubmit={handleSubmit} className="pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <label className="fld">
          <span className="lbl">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@appleglobalcare.com"
            required
            autoFocus
          />
        </label>
        <label className="fld">
          <span className="lbl">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            minLength={8}
          />
        </label>

        {error && (
          <div style={{ fontSize: 12, color: "#9c2c2c", background: "#fbe9e9", borderRadius: 7, padding: "8px 10px" }}>
            {error}
          </div>
        )}

        <button type="submit" className="btn pri" disabled={submitting} style={{ width: "100%" }}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>

        <div className="dim" style={{ fontSize: 11.5, textAlign: "center" }}>
          Demo seed account: <code>admin@appleglobalcare.com</code> /{" "}
          <code>admin@123!</code> — every role has its own login in the same
          pattern (see the root README for the full table).
        </div>
      </form>
    </div>
  );
}

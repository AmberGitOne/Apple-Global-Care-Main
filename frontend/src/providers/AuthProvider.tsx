"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authApi,
  ApiError,
  type AuthenticatedUser,
  type LoginPayload,
  type RegisterPayload,
} from "@/lib/api";
import {
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
  clearSession,
} from "@/lib/api/token-store";

interface AuthContextValue {
  user: AuthenticatedUser | null;
  /** True while the initial session-restore (silent refresh) is in flight. */
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Real authentication against the NestJS backend (POST /auth/login, /register,
 * /refresh, /logout, GET /auth/me). Wraps the whole app in RootLayout so every
 * screen/hook can call useAuth() to read the signed-in user or trigger sign-out.
 *
 * On mount, it silently tries to turn a stored refresh token back into a fresh
 * session (so a page reload doesn't force a re-login) before rendering children.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setIsLoading(false);
        return;
      }
      try {
        const tokens = await authApi.refresh(refreshToken);
        setAccessToken(tokens.accessToken);
        setRefreshToken(tokens.refreshToken);
        const me = await authApi.me();
        if (!cancelled) setUser(me);
      } catch {
        clearSession();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    setError(null);
    try {
      const tokens = await authApi.login(payload);
      setAccessToken(tokens.accessToken);
      setRefreshToken(tokens.refreshToken);
      const me = await authApi.me();
      setUser(me);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unable to sign in. Please try again.");
      throw e;
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    setError(null);
    try {
      const tokens = await authApi.register(payload);
      setAccessToken(tokens.accessToken);
      setRefreshToken(tokens.refreshToken);
      const me = await authApi.me();
      setUser(me);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unable to create the account.");
      throw e;
    }
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // Best-effort server-side revoke; clear the local session regardless.
    } finally {
      clearSession();
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      register,
      logout,
      error,
    }),
    [user, isLoading, login, register, logout, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth() must be used inside <AuthProvider>");
  return ctx;
}

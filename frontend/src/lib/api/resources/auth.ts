import { api } from "../http-client";
import type { AuthenticatedUser, AuthTokens, Department, Role } from "../types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  role: Role;
  department?: Department;
  jobTitle?: string;
}

// Matches backend/src/auth. Only /auth/login and /auth/refresh are @Public();
// /auth/me, /auth/logout, and /auth/register (admin/DADMIN/DIT-only — see
// backend/src/auth/auth.controller.ts) all need the caller's own access
// token attached, since account creation is an admin action, not public
// self-signup (self-registration with an arbitrary role would defeat
// role-based access control entirely).
export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<AuthTokens>("/auth/login", payload, { skipAuth: true, skipRefreshRetry: true }),

  /** Admin-only: creates a new account with a given role. Requires the
   *  calling admin's own access token (not skipAuth) — see the backend
   *  comment above for why this can no longer be public self-registration. */
  register: (payload: RegisterPayload) => api.post<AuthTokens>("/auth/register", payload),

  refresh: (refreshToken: string) =>
    api.post<AuthTokens>(
      "/auth/refresh",
      { refreshToken },
      { skipAuth: true, skipRefreshRetry: true },
    ),

  logout: (refreshToken: string) =>
    api.post<{ success: boolean }>("/auth/logout", { refreshToken }, { skipRefreshRetry: true }),

  me: () => api.get<AuthenticatedUser>("/auth/me"),
};

// Holds the JWT access token in memory only (never in localStorage, to limit
// XSS blast radius) and the refresh token in localStorage (same persistence
// model the legacy runtime already uses for aglc-screen/aglc-theme/aglc-role),
// so a page refresh can silently obtain a new access token instead of forcing
// a re-login.
const REFRESH_TOKEN_KEY = "aglc-refresh-token";

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setRefreshToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
    else window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // localStorage can throw in private-browsing modes; fail silently, same
    // as the legacy runtime's own load()/save() try/catch pattern.
  }
}

export function clearSession(): void {
  setAccessToken(null);
  setRefreshToken(null);
}

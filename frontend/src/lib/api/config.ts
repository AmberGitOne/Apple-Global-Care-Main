// Single source of truth for the backend's base URL. Falls back to the local
// NestJS dev server default (see backend/.env.example PORT=4000, API_PREFIX=api/v1)
// so the app still works out of the box without a .env.local file.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:4000/api/v1";

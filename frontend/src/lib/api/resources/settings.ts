import { api } from "../http-client";

// Matches backend/src/settings — generic key/value app settings (e.g. marginFloor).
export const settingsApi = {
  list: () => api.get<Record<string, string>>("/settings"),
  get: (key: string) => api.get<string | null>(`/settings/${key}`),
  upsert: (key: string, value: string) => api.put<{ key: string; value: string }>("/settings", { key, value }),
};

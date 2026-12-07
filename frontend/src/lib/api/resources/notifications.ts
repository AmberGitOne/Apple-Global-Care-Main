import { api } from "../http-client";

export interface Notification {
  id: string;
  title: string;
  detail: string | null;
  goTo: string | null;
  read: boolean;
  userId: string | null;
  createdAt: string;
}

// Matches backend/src/notifications — the topbar bell-icon panel.
export const notificationsApi = {
  listMine: () => api.get<{ items: Notification[]; unread: number }>("/notifications"),
  create: (payload: { title: string; detail?: string; goTo?: string; userId?: string }) =>
    api.post<Notification>("/notifications", payload),
  markRead: (id: string) => api.patch<Notification>(`/notifications/${id}/read`),
  markAllRead: () => api.patch<{ success: boolean }>("/notifications/read-all"),
};

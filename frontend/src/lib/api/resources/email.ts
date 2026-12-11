import { api } from "../http-client";

export interface EmailAccount {
  id: string;
  emailAddress: string;
  connectedAt: string;
  updatedAt: string;
}

export interface ConnectGmailResponse {
  authUrl: string;
}

export interface SyncEmailsResponse {
  synced: number;
  total?: number;
  message?: string;
}

// Matches backend/src/email — Gmail OAuth connect/sync/disconnect for the
// Mail Inbox screen. /connect and /sync take query params (not a JSON body):
// backend/src/email/email.controller.ts reads them via @Query(), since
// /connect has no side effects of its own (it only builds a consent URL)
// and /sync's filters map cleanly onto GET-style query params.
export const emailApi = {
  connect: (redirectTo?: string) =>
    api.get<ConnectGmailResponse>(
      `/email/connect${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`,
    ),
  sync: (opts: { maxResults?: number; fullSync?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (opts.maxResults !== undefined) params.set("maxResults", String(opts.maxResults));
    if (opts.fullSync !== undefined) params.set("fullSync", String(opts.fullSync));
    const qs = params.toString();
    return api.post<SyncEmailsResponse>(`/email/sync${qs ? `?${qs}` : ""}`);
  },
  accounts: () => api.get<EmailAccount[]>("/email/accounts"),
  disconnect: (id: string) =>
    api.delete<{ success: boolean }>(`/email/disconnect/${id}`),
};
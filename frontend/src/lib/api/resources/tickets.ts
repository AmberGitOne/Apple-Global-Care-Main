import { api, ApiError } from "../http-client";
import { API_BASE_URL } from "../config";
import { getAccessToken } from "../token-store";
import type {
  Department,
  MessageSide,
  Paginated,
  TicketChannel,
  TicketFolder,
  TicketPriority,
  TicketStatus,
} from "../types";

export interface TicketAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  authorId: string | null;
  side: MessageSide;
  channel: TicketChannel | null;
  body: string;
  isNote: boolean;
  sentAt: string;
  attachments?: TicketAttachment[];
}

export interface Ticket {
  id: string;
  code: string;
  fromName: string;
  fromKind: string | null;
  subject: string;
  preview: string | null;
  channel: TicketChannel;
  desk: Department | null;
  folder: TicketFolder;
  priority: TicketPriority;
  /** Deal pipeline stage — independent of `folder`/`unread`. */
  status: TicketStatus;
  unread: boolean;
  starred: boolean;
  hasAttachment: boolean;
  escalatedTo: string | null;
  ownerId: string | null;
  owner: { id: string; name: string; initials: string } | null;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  labels: { label: { id: string; name: string; colour: string } }[];
  // Present on GET /tickets/:id, PATCH /tickets/:id/open, and most single-
  // ticket mutations (see backend/src/tickets/tickets.service.ts's
  // TICKET_INCLUDE) — but deliberately omitted from GET /tickets (the
  // paginated list) via the lighter TICKET_LIST_INCLUDE, since no list-view
  // UI ever renders message bodies and including every ticket's full thread
  // on every page load was needlessly slow once messages carry full email
  // text instead of short snippets. Optional here so list-sourced Ticket
  // objects (used to render the detail panel instantly before its own
  // messages fetch resolves) don't need a fake empty array.
  messages?: TicketMessage[];
  createdAt: string;
  updatedAt: string;
  // Set only when a real message (inbound sync or outbound reply, not an
  // internal note) is added — unlike `updatedAt`, which Prisma bumps on
  // every write to the row (opening it, starring it, toggling a label, ...).
  // The mailbox list's "time received"/"time sent" column reads this field,
  // not `updatedAt`. See backend/prisma/schema.prisma's comment on
  // Ticket.lastMessageAt for the full explanation.
  lastMessageAt: string;
}

export interface CreateTicketPayload {
  fromName: string;
  fromKind?: string;
  subject: string;
  preview?: string;
  channel: TicketChannel;
  desk?: Department;
  priority?: TicketPriority;
  hasAttachment?: boolean;
  caseId?: string;
  ownerId?: string;
  body?: string;
}

export interface QueryTicketsParams {
  page?: number;
  pageSize?: number;
  q?: string;
  folder?: TicketFolder;
  desk?: Department;
  channel?: TicketChannel;
  priority?: TicketPriority;
  /** Deal pipeline stage filter — backs the "New"/"Unanswered"/status dropdown. */
  status?: TicketStatus;
  unreadOnly?: boolean;
  hasAttachment?: boolean;
  labelId?: string;
}

function toQueryString(params: object): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") usp.set(key, String(value));
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

// Builds a multipart/form-data body carrying both the plain text fields and
// any attached files, for the two endpoints that accept uploads (POST
// /tickets and POST /tickets/:id/messages — see backend/src/tickets/
// tickets.controller.ts's AnyFilesInterceptor routes). http-client.ts's
// apiFetch() detects a FormData body and skips JSON.stringify/Content-Type
// so the browser can set its own multipart boundary header.
function toFormData(fields: object, files: File[]): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    fd.append(key, typeof value === "boolean" ? String(value) : (value as string));
  }
  for (const file of files) fd.append("files", file);
  return fd;
}

/**
 * Fetches an attachment's raw bytes and returns a local blob: URL for it —
 * NOT a plain API path, since the download route requires the same JWT
 * Authorization header every other request needs, which a plain <a href>
 * can't attach (browsers don't let navigation carry custom headers). Callers
 * must revokeObjectURL() the result once done with it (see
 * TicketDetailPanel's attachment chip onClick handler).
 */
export async function fetchAttachmentBlobUrl(ticketId: string, attachmentId: string): Promise<string> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE_URL}/tickets/${ticketId}/attachments/${attachmentId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    throw new ApiError({
      statusCode: res.status,
      error: res.statusText,
      message: "Could not download the attachment.",
      path: `/tickets/${ticketId}/attachments/${attachmentId}`,
      timestamp: new Date().toISOString(),
    });
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// Matches backend/src/tickets — the Gmail-style service desk mailbox.
export const ticketsApi = {
  list: (params: QueryTicketsParams = {}) =>
    api.get<Paginated<Ticket>>(`/tickets${toQueryString(params)}`),

  folderCounts: () => api.get<Record<TicketFolder, number>>("/tickets/folder-counts"),

  get: (id: string) => api.get<Ticket>(`/tickets/${id}`),

  create: (payload: CreateTicketPayload, files: File[] = []) =>
    files.length
      ? api.post<Ticket>("/tickets", toFormData(payload, files))
      : api.post<Ticket>("/tickets", payload),

  open: (id: string) => api.patch<Ticket>(`/tickets/${id}/open`),

  /** Advances/changes the deal pipeline stage. */
  updateTicketStatus: (id: string, status: TicketStatus) =>
    api.patch<Ticket>(`/tickets/${id}/status`, { status }),

  update: (id: string, payload: Partial<CreateTicketPayload & { folder: TicketFolder; unread: boolean; starred: boolean }>) =>
    api.patch<Ticket>(`/tickets/${id}`, payload),

  /** Soft delete: moves the ticket to Trash. */
  remove: (id: string) => api.delete<{ success: boolean }>(`/tickets/${id}`),

  /** Moves a trashed ticket back to the inbox. */
  restore: (id: string) => api.patch<Ticket>(`/tickets/${id}/restore`),

  /** Permanently deletes a ticket — cannot be undone. */
  purge: (id: string) => api.delete<{ success: boolean }>(`/tickets/${id}/purge`),

  addMessage: (
    id: string,
    payload: { body: string; isNote?: boolean; channel?: TicketChannel; after?: "closed" | "waiting" },
    files: File[] = [],
  ) =>
    files.length
      ? api.post<{ message: TicketMessage; ticket: Ticket }>(
          `/tickets/${id}/messages`,
          toFormData(payload, files),
        )
      : api.post<{ message: TicketMessage; ticket: Ticket }>(`/tickets/${id}/messages`, payload),

  bulkUpdate: (ids: string[], payload: { folder?: TicketFolder; starred?: boolean }) =>
    api.patch<{ success: boolean; count: number }>("/tickets/bulk", { ids, ...payload }),

  addLabel: (id: string, labelId: string) => api.post<Ticket>(`/tickets/${id}/labels/${labelId}`),

  removeLabel: (id: string, labelId: string) =>
    api.delete<Ticket>(`/tickets/${id}/labels/${labelId}`),
};

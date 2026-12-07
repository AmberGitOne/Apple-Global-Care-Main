import { api } from "../http-client";
import type {
  Department,
  MessageSide,
  Paginated,
  TicketChannel,
  TicketFolder,
  TicketPriority,
} from "../types";

export interface TicketMessage {
  id: string;
  ticketId: string;
  authorId: string | null;
  side: MessageSide;
  channel: TicketChannel | null;
  body: string;
  isNote: boolean;
  sentAt: string;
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
  unread: boolean;
  starred: boolean;
  hasAttachment: boolean;
  escalatedTo: string | null;
  ownerId: string | null;
  owner: { id: string; name: string; initials: string } | null;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  labels: { label: { id: string; name: string; colour: string } }[];
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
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

// Matches backend/src/tickets — the Gmail-style service desk mailbox.
export const ticketsApi = {
  list: (params: QueryTicketsParams = {}) =>
    api.get<Paginated<Ticket>>(`/tickets${toQueryString(params)}`),

  folderCounts: () => api.get<Record<TicketFolder, number>>("/tickets/folder-counts"),

  get: (id: string) => api.get<Ticket>(`/tickets/${id}`),

  create: (payload: CreateTicketPayload) => api.post<Ticket>("/tickets", payload),

  open: (id: string) => api.patch<Ticket>(`/tickets/${id}/open`),

  update: (id: string, payload: Partial<CreateTicketPayload & { folder: TicketFolder; unread: boolean; starred: boolean }>) =>
    api.patch<Ticket>(`/tickets/${id}`, payload),

  remove: (id: string) => api.delete<{ success: boolean }>(`/tickets/${id}`),

  addMessage: (
    id: string,
    payload: { body: string; isNote?: boolean; channel?: TicketChannel; after?: "closed" | "waiting" },
  ) => api.post<{ message: TicketMessage; ticket: Ticket }>(`/tickets/${id}/messages`, payload),

  bulkUpdate: (ids: string[], payload: { folder?: TicketFolder; starred?: boolean }) =>
    api.patch<{ success: boolean; count: number }>("/tickets/bulk", { ids, ...payload }),

  addLabel: (id: string, labelId: string) => api.post<Ticket>(`/tickets/${id}/labels/${labelId}`),

  removeLabel: (id: string, labelId: string) =>
    api.delete<Ticket>(`/tickets/${id}/labels/${labelId}`),
};

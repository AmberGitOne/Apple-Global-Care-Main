import { api } from "../http-client";
import type { QuoteStatus } from "../types";

export interface QuoteOption {
  id: string;
  quoteId: string;
  key: string;
  name: string;
  note: string | null;
  origin: string | null;
  leadDays: string | null;
  landedCost: number | null;
  fee: number | null;
  shown: boolean;
  isDefault: boolean;
}

export interface QuoteLogEntry {
  id: string;
  quoteId: string;
  text: string;
  by: string | null;
  occurredAt: string;
}

export interface Quote {
  id: string;
  code: string;
  patientName: string | null;
  drug: string | null;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  status: QuoteStatus;
  options: QuoteOption[];
  log: QuoteLogEntry[];
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/quotes — patient quotes with A/B/C sourcing options.
export const quotesApi = {
  list: () => api.get<Quote[]>("/quotes"),
  get: (id: string) => api.get<Quote>(`/quotes/${id}`),
  create: (payload: { patientName?: string; drug?: string; caseId?: string }) =>
    api.post<Quote>("/quotes", payload),
  addOption: (id: string, payload: Partial<QuoteOption> & { key: string; name: string }) =>
    api.post<Quote>(`/quotes/${id}/options`, payload),
  updateOption: (id: string, optionId: string, payload: Partial<QuoteOption>) =>
    api.patch<Quote>(`/quotes/${id}/options/${optionId}`, payload),
  setStatus: (id: string, status: QuoteStatus) =>
    api.patch<Quote>(`/quotes/${id}/status`, { status }),
  remove: (id: string) => api.delete<{ success: boolean }>(`/quotes/${id}`),
};

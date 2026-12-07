import { api } from "../http-client";
import type { RfqLineState } from "../types";

export interface RfqLine {
  id: string;
  rfqId: string;
  country: string;
  partner: string | null;
  maker: string | null;
  pack: string | null;
  batch: string | null;
  expiry: string | null;
  available: string | null;
  landedCost: number | null;
  leadDays: string | null;
  rating: string | null;
  flag: string | null;
  note: string | null;
  state: RfqLineState;
  selected: boolean;
}

export interface RfqLogEntry {
  id: string;
  rfqId: string;
  text: string;
  by: string | null;
  occurredAt: string;
}

export interface Rfq {
  id: string;
  code: string;
  drug: string;
  spec: string | null;
  quantity: string | null;
  neededBy: string | null;
  destination: string | null;
  storage: string | null;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  lines: RfqLine[];
  log: RfqLogEntry[];
  sentAt: string;
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/rfqs — sourcing RFQs with per-country partner lines.
export const rfqsApi = {
  list: () => api.get<Rfq[]>("/rfqs"),
  get: (id: string) => api.get<Rfq>(`/rfqs/${id}`),
  create: (payload: {
    drug: string;
    spec?: string;
    quantity?: string;
    neededBy?: string;
    destination?: string;
    storage?: string;
    caseId?: string;
  }) => api.post<Rfq>("/rfqs", payload),
  addLine: (id: string, payload: Partial<RfqLine> & { country: string }) =>
    api.post<Rfq>(`/rfqs/${id}/lines`, payload),
  updateLine: (id: string, lineId: string, payload: Partial<RfqLine>) =>
    api.patch<Rfq>(`/rfqs/${id}/lines/${lineId}`, payload),
  selectLine: (id: string, lineId: string) => api.patch<Rfq>(`/rfqs/${id}/lines/${lineId}/select`),
  addLog: (id: string, text: string, by?: string) =>
    api.post<Rfq>(`/rfqs/${id}/log`, { text, by }),
  remove: (id: string) => api.delete<{ success: boolean }>(`/rfqs/${id}`),
};

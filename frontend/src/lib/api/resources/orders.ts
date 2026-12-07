import { api } from "../http-client";
import type { OrderPaymentStatus } from "../types";

export interface OrderLogEntry {
  id: string;
  orderId: string;
  text: string;
  by: string | null;
  occurredAt: string;
}

export interface Order {
  id: string;
  code: string;
  drug: string;
  customerName: string;
  country: string | null;
  coldChain: boolean;
  note: string | null;
  dueDate: string | null;
  timeLeft: string | null;
  atRisk: boolean;
  payment: OrderPaymentStatus;
  ownerName: string | null;
  stage: number;
  value: string | null;
  hold: string | null;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  deliveredAt: string | null;
  log: OrderLogEntry[];
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/orders — the 5-stage fulfilment pipeline.
export const ordersApi = {
  list: (params: { stage?: number; coldChainOnly?: boolean } = {}) => {
    const usp = new URLSearchParams();
    if (params.stage !== undefined) usp.set("stage", String(params.stage));
    if (params.coldChainOnly) usp.set("coldChainOnly", "true");
    const qs = usp.toString();
    return api.get<Order[]>(`/orders${qs ? `?${qs}` : ""}`);
  },
  get: (id: string) => api.get<Order>(`/orders/${id}`),
  create: (payload: {
    drug: string;
    customerName: string;
    country?: string;
    coldChain?: boolean;
    note?: string;
    dueDate?: string;
    ownerName?: string;
    value?: string;
    caseId?: string;
  }) => api.post<Order>("/orders", payload),
  update: (id: string, payload: Partial<Order>) => api.patch<Order>(`/orders/${id}`, payload),
  advanceStage: (id: string, by?: string) => api.patch<Order>(`/orders/${id}/advance`, { by }),
  addLog: (id: string, text: string, by?: string) =>
    api.post<Order>(`/orders/${id}/log`, { text, by }),
  remove: (id: string) => api.delete<{ success: boolean }>(`/orders/${id}`),
};

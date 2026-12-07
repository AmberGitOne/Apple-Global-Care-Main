import { api } from "../http-client";

export interface ColdChainShipment {
  id: string;
  orderId: string | null;
  code: string;
  origin: string | null;
  destination: string | null;
  loggerCode: string | null;
  excursionState: string | null;
  decision: string | null;
  capaRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/cold-chain — shipment loggers, excursion decisions.
export const coldChainApi = {
  list: () => api.get<ColdChainShipment[]>("/cold-chain"),
  get: (id: string) => api.get<ColdChainShipment>(`/cold-chain/${id}`),
  create: (payload: { orderId?: string; origin?: string; destination?: string; loggerCode?: string }) =>
    api.post<ColdChainShipment>("/cold-chain", payload),
  recordDecision: (id: string, decision: string, capaRequired: boolean) =>
    api.patch<ColdChainShipment>(`/cold-chain/${id}/decision`, { decision, capaRequired }),
  updateExcursionState: (id: string, excursionState: string) =>
    api.patch<ColdChainShipment>(`/cold-chain/${id}/excursion-state`, { excursionState }),
};

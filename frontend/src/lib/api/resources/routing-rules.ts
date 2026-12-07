import { api } from "../http-client";
import type { Department } from "../types";

export interface RoutingRule {
  id: string;
  keywords: string;
  desk: Department;
  position: number;
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/routing-rules — the Admin screen's keyword → desk rules.
export const routingRulesApi = {
  list: () => api.get<RoutingRule[]>("/routing-rules"),
  create: (payload: { keywords: string; desk: Department; position?: number }) =>
    api.post<RoutingRule>("/routing-rules", payload),
  update: (id: string, payload: Partial<{ keywords: string; desk: Department }>) =>
    api.patch<RoutingRule>(`/routing-rules/${id}`, payload),
  moveUp: (id: string) => api.patch<RoutingRule[]>(`/routing-rules/${id}/up`),
  remove: (id: string) => api.delete<{ success: boolean }>(`/routing-rules/${id}`),
};

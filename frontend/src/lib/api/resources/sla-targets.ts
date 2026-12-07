import { api } from "../http-client";
import type { Department } from "../types";

export interface SlaTarget {
  id: string;
  desk: Department;
  firstReply: string;
  updatedAt: string;
}

// Matches backend/src/sla-targets — the Admin screen's per-desk SLA inputs.
export const slaTargetsApi = {
  list: () => api.get<SlaTarget[]>("/sla-targets"),
  upsert: (payload: { desk: Department; firstReply: string }) =>
    api.put<SlaTarget>("/sla-targets", payload),
};

import { api } from "../http-client";
import type { Deviation } from "./qa-releases";
import type { DeviationSeverity } from "../types";

export type { Deviation };

// Matches backend/src/deviations.
export const deviationsApi = {
  list: () => api.get<Deviation[]>("/deviations"),
  create: (payload: { what: string; qaReleaseId?: string; batch?: string; severity?: DeviationSeverity }) =>
    api.post<Deviation>("/deviations", payload),
  updateState: (id: string, state: string) =>
    api.patch<Deviation>(`/deviations/${id}/state`, { state }),
};

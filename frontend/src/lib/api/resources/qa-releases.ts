import { api } from "../http-client";
import type { DeviationSeverity, QaStatus } from "../types";

export interface QaCheck {
  id: string;
  qaReleaseId: string;
  label: string;
  detail: string | null;
  passed: boolean;
  position: number;
}

export interface Deviation {
  id: string;
  code: string;
  qaReleaseId: string | null;
  batch: string | null;
  what: string;
  severity: DeviationSeverity;
  state: string;
  createdAt: string;
  updatedAt: string;
}

export interface QaRelease {
  id: string;
  orderId: string | null;
  order: { id: string; code: string; customerName: string } | null;
  product: string;
  batch: string;
  supplierName: string | null;
  expiry: string | null;
  tempReading: string | null;
  tempInRange: boolean;
  handlingRange: string | null;
  forWhom: string | null;
  receivedBy: string | null;
  signedBy: string | null;
  waitingFor: string | null;
  status: QaStatus;
  quarantineReason: string | null;
  checks: QaCheck[];
  deviations: Deviation[];
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/qa-releases — QA/QC batch release workflow.
export const qaReleasesApi = {
  list: (status?: QaStatus) =>
    api.get<QaRelease[]>(`/qa-releases${status ? `?status=${status}` : ""}`),
  get: (id: string) => api.get<QaRelease>(`/qa-releases/${id}`),
  create: (payload: { product: string; batch: string } & Record<string, unknown>) =>
    api.post<QaRelease>("/qa-releases", payload),
  addCheck: (id: string, payload: { label: string; detail?: string; passed: boolean }) =>
    api.post<QaRelease>(`/qa-releases/${id}/checks`, payload),
  setStatus: (id: string, status: QaStatus, quarantineReason?: string) =>
    api.patch<QaRelease>(`/qa-releases/${id}/status`, { status, quarantineReason }),
};

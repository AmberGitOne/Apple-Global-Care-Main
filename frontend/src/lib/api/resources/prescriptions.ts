import { api } from "../http-client";
import type { PrescriptionQueryState, PrescriptionStatus } from "../types";

export interface PrescriptionCheck {
  id: string;
  prescriptionId: string;
  label: string;
  detail: string | null;
  passed: boolean;
  position: number;
}

export interface PrescriptionQuery {
  id: string;
  prescriptionId: string;
  question: string;
  sentAt: string | null;
  state: PrescriptionQueryState;
  answer: string | null;
}

export interface Prescription {
  id: string;
  code: string;
  patientName: string;
  dob: string | null;
  mrn: string | null;
  country: string | null;
  drug: string;
  dose: string | null;
  diagnosis: string | null;
  hospital: string | null;
  department: string | null;
  prescriber: string | null;
  prescriberReg: string | null;
  prescribedOn: string | null;
  receivedAt: string | null;
  tag: string | null;
  slaBreached: boolean;
  caseId: string | null;
  case: { id: string; code: string; patientName: string } | null;
  status: PrescriptionStatus;
  checks: PrescriptionCheck[];
  queries: PrescriptionQuery[];
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/prescriptions — the Rx verification queue.
export const prescriptionsApi = {
  list: (params: { status?: PrescriptionStatus; slaOnly?: boolean; mineOnly?: boolean } = {}) => {
    const usp = new URLSearchParams();
    if (params.status) usp.set("status", params.status);
    if (params.slaOnly) usp.set("slaOnly", "true");
    if (params.mineOnly) usp.set("mineOnly", "true");
    const qs = usp.toString();
    return api.get<Prescription[]>(`/prescriptions${qs ? `?${qs}` : ""}`);
  },
  get: (id: string) => api.get<Prescription>(`/prescriptions/${id}`),
  create: (payload: { patientName: string; drug: string } & Record<string, unknown>) =>
    api.post<Prescription>("/prescriptions", payload),
  setStatus: (id: string, status: PrescriptionStatus) =>
    api.patch<Prescription>(`/prescriptions/${id}/status`, { status }),
  addCheck: (id: string, payload: { label: string; detail?: string; passed: boolean }) =>
    api.post<Prescription>(`/prescriptions/${id}/checks`, payload),
  askQuery: (id: string, question: string) =>
    api.post<Prescription>(`/prescriptions/${id}/queries`, { question }),
  answerQuery: (id: string, queryId: string, answer: string) =>
    api.patch<Prescription>(`/prescriptions/${id}/queries/${queryId}`, { answer }),
};

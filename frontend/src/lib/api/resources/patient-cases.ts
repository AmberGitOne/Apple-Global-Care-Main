import { api } from "../http-client";

export interface CaseTimelineEntry {
  id: string;
  caseId: string;
  kind: string;
  colour: string | null;
  title: string;
  tag: string | null;
  detail: string | null;
  occurredAt: string;
}

export interface PatientCase {
  id: string;
  code: string;
  patientName: string;
  drug: string;
  destination: string | null;
  managerId: string | null;
  manager: { id: string; name: string; initials: string } | null;
  stage: number;
  timeline: CaseTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PatientCaseDetail extends PatientCase {
  tickets: unknown[];
  rfqs: unknown[];
  quotes: unknown[];
  orders: unknown[];
  prescriptions: unknown[];
}

// Matches backend/src/patient-cases — the case hub linking tickets, RFQs,
// quotes, orders and prescriptions together.
export const patientCasesApi = {
  list: () => api.get<PatientCase[]>("/patient-cases"),
  get: (id: string) => api.get<PatientCaseDetail>(`/patient-cases/${id}`),
  create: (payload: { patientName: string; drug: string; destination?: string; managerId?: string }) =>
    api.post<PatientCase>("/patient-cases", payload),
  update: (id: string, payload: Partial<{ patientName: string; drug: string; stage: number }>) =>
    api.patch<PatientCase>(`/patient-cases/${id}`, payload),
  addTimelineEntry: (
    id: string,
    payload: { kind: string; title: string; colour?: string; tag?: string; detail?: string },
  ) => api.post<CaseTimelineEntry>(`/patient-cases/${id}/timeline`, payload),
  remove: (id: string) => api.delete<{ success: boolean }>(`/patient-cases/${id}`),
};

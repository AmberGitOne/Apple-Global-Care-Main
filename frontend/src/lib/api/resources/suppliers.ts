import { api } from "../http-client";
import type { Paginated, SupplierStatus } from "../types";

export interface SupplierCertificate {
  id: string;
  supplierId: string;
  type: string;
  number: string | null;
  body: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  createdAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  category: string | null;
  country: string | null;
  city: string | null;
  regNumber: string | null;
  contact: string | null;
  email: string | null;
  phone: string | null;
  terms: string | null;
  currency: string | null;
  leadTimeDays: string | null;
  status: SupplierStatus;
  rating: string | null;
  lastAudit: string | null;
  certificates: SupplierCertificate[];
  createdAt: string;
  updatedAt: string;
}

export interface QuerySuppliersParams {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: SupplierStatus;
  category?: string;
  country?: string;
}

// Matches backend/src/suppliers — supplier master + certificates.
export const suppliersApi = {
  list: (params: QuerySuppliersParams = {}) => {
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") usp.set(k, String(v));
    const qs = usp.toString();
    return api.get<Paginated<Supplier>>(`/suppliers${qs ? `?${qs}` : ""}`);
  },
  get: (id: string) => api.get<Supplier>(`/suppliers/${id}`),
  create: (payload: { name: string } & Record<string, unknown>) =>
    api.post<Supplier>("/suppliers", payload),
  update: (id: string, payload: Partial<Supplier>) => api.patch<Supplier>(`/suppliers/${id}`, payload),
  remove: (id: string) => api.delete<{ success: boolean }>(`/suppliers/${id}`),
  addCertificate: (id: string, payload: { type: string } & Record<string, unknown>) =>
    api.post<Supplier>(`/suppliers/${id}/certificates`, payload),
  removeCertificate: (id: string, certId: string) =>
    api.delete<Supplier>(`/suppliers/${id}/certificates/${certId}`),
};

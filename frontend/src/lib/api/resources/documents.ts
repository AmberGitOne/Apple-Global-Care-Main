import { api } from "../http-client";
import { API_BASE_URL } from "../config";
import { getAccessToken } from "../token-store";
import type { Paginated } from "../types";

export type CommercialDocType = "PROFORMA_INVOICE" | "PURCHASE_ORDER" | "QUOTATION";
export type CommercialDocStatus = "DRAFT" | "SENT";

export interface DocumentLineItem {
  name: string;
  hsnSac?: string;
  quantity: number;
  unit?: string;
  pricePerUnit: number;
  pack?: string;
  leadTime?: string;
  gstRate?: number;
}

export interface CommercialDocument {
  id: string;
  type: CommercialDocType;
  docNumber: string;
  status: CommercialDocStatus;
  partyName: string;
  partyAddress: string | null;
  partyEmail: string | null;
  partyGstin: string | null;
  partyState: string | null;
  placeOfSupply: string | null;
  dueDate: string | null;
  terms: string | null;
  lineItems: DocumentLineItem[];
  currency: string;
  shipping: number;
  advancePaid: number;
  amountInWords: string | null;
  notes: string | null;
  paymentTerms: string | null;
  deliveryTerms: string | null;
  priceBasis: string | null;
  samplesTerms: string | null;
  documentsOnOrder: string | null;
  termsAndConditions: string | null;
  bankName: string | null;
  bankAccount: string | null;
  bankIfsc: string | null;
  createdById: string | null;
  createdBy: { id: string; name: string; initials: string } | null;
  sentAt: string | null;
  sentTo: string | null;
  createdAt: string;
  updatedAt: string;
}

// Mirrors backend/src/documents/dto/create-document.dto.ts exactly — the
// backend's global ValidationPipe has forbidNonWhitelisted:true, so any
// extra field here would be rejected with a 400.
export interface CreateDocumentPayload {
  type: CommercialDocType;
  partyName: string;
  partyAddress?: string;
  partyEmail?: string;
  partyGstin?: string;
  partyState?: string;
  placeOfSupply?: string;
  dueDate?: string;
  terms?: string;
  lineItems: DocumentLineItem[];
  currency?: string;
  shipping?: number;
  advancePaid?: number;
  notes?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  priceBasis?: string;
  samplesTerms?: string;
  documentsOnOrder?: string;
  termsAndConditions?: string;
  bankName?: string;
  bankAccount?: string;
  bankIfsc?: string;
}

export type UpdateDocumentPayload = Partial<CreateDocumentPayload>;

export interface QueryDocumentsParams {
  page?: number;
  pageSize?: number;
  q?: string;
  type?: CommercialDocType;
  status?: CommercialDocStatus;
}

export interface SendDocumentPayload {
  to: string;
  subject?: string;
  message?: string;
}

function toQueryString(params: object): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") usp.set(key, String(value));
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

// Matches backend/src/documents — shared PI (Proforma Invoice, used from the
// Accounts/Finance screen) and PO (Purchase Order, used from the Sales/
// Purchasing screen) template, preview and "send to customer" endpoints.
export const documentsApi = {
  list: (params: QueryDocumentsParams = {}) =>
    api.get<Paginated<CommercialDocument>>(`/documents${toQueryString(params)}`),
  get: (id: string) => api.get<CommercialDocument>(`/documents/${id}`),
  create: (payload: CreateDocumentPayload) => api.post<CommercialDocument>("/documents", payload),
  update: (id: string, payload: UpdateDocumentPayload) =>
    api.patch<CommercialDocument>(`/documents/${id}`, payload),
  remove: (id: string) => api.delete<{ success: boolean }>(`/documents/${id}`),
  send: (id: string, payload: SendDocumentPayload) =>
    api.post<CommercialDocument>(`/documents/${id}/send`, payload),
  // The PDF endpoint returns a raw binary body (not the { data, meta } JSON
  // envelope — see DocumentsController.downloadPdf's @Res() bypass), so it
  // can't go through apiFetch()'s JSON unwrapping. Fetches the blob directly,
  // attaching the same bearer token apiFetch would.
  pdfUrl: (id: string) => `${API_BASE_URL}/documents/${id}/pdf`,
  fetchPdfBlob: async (id: string): Promise<Blob> => {
    const token = getAccessToken();
    const res = await fetch(`${API_BASE_URL}/documents/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error(`Could not load the PDF (${res.status})`);
    return res.blob();
  },
};

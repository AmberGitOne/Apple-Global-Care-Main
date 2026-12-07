import { api } from "../http-client";
import type { Paginated } from "../types";

export type CustomerAccountStatus = "ACTIVE" | "OVER_LIMIT" | "ONBOARDING" | "SUSPENDED";
export type LicenceStatus = "VERIFIED" | "RENEWAL_DUE" | "EXPIRED" | "NOT_REQUIRED";

export interface CustomerAccount {
  id: string;
  code: string;
  name: string;
  type: string | null;
  country: string | null;
  creditLimit: number;
  exposure: number;
  terms: string | null;
  licenceStatus: LicenceStatus;
  status: CustomerAccountStatus;
  ownerId: string | null;
  owner: { id: string; name: string; initials: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAccountKpis {
  activeAccounts: number;
  creditExposure: number;
  overLimit: number;
  licenceRenewalsDue: number;
}

// Mirrors backend/src/customer-accounts/dto/create-customer-account.dto.ts
// exactly — the backend's global ValidationPipe has forbidNonWhitelisted:true,
// so any extra field here would be rejected with a 400 (see the equivalent
// comment in resources/employees.ts for the bug this pattern prevents).
export interface CreateCustomerAccountPayload {
  name: string;
  type?: string;
  country?: string;
  creditLimit?: number;
  exposure?: number;
  terms?: string;
  licenceStatus?: LicenceStatus;
  status?: CustomerAccountStatus;
  ownerId?: string;
}

export type UpdateCustomerAccountPayload = Partial<CreateCustomerAccountPayload>;

export interface QueryCustomerAccountsParams {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: CustomerAccountStatus;
  type?: string;
  country?: string;
}

function toQueryString(params: object): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") usp.set(key, String(value));
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

// Matches backend/src/customer-accounts — the Sales desk's "Customers" screen.
export const customerAccountsApi = {
  list: (params: QueryCustomerAccountsParams = {}) =>
    api.get<Paginated<CustomerAccount>>(`/customer-accounts${toQueryString(params)}`),
  kpis: () => api.get<CustomerAccountKpis>("/customer-accounts/kpis"),
  get: (id: string) => api.get<CustomerAccount>(`/customer-accounts/${id}`),
  create: (payload: CreateCustomerAccountPayload) =>
    api.post<CustomerAccount>("/customer-accounts", payload),
  update: (id: string, payload: UpdateCustomerAccountPayload) =>
    api.patch<CustomerAccount>(`/customer-accounts/${id}`, payload),
  remove: (id: string) => api.delete<{ success: boolean }>(`/customer-accounts/${id}`),
};

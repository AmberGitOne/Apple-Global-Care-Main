import { api } from "../http-client";
import type { WarehouseStatus } from "../types";

export interface WarehouseItem {
  id: string;
  orderId: string | null;
  patientName: string | null;
  drug: string;
  batch: string | null;
  expiry: string | null;
  location: string | null;
  quantity: string | null;
  fefoCheck: string | null;
  status: WarehouseStatus;
  coldChain: boolean;
  altBatch: string | null;
  altExpiry: string | null;
  altLocation: string | null;
  photographed: boolean;
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/warehouse — pick → pack → dispatch state machine.
export const warehouseApi = {
  list: (status?: WarehouseStatus) =>
    api.get<WarehouseItem[]>(`/warehouse${status ? `?status=${status}` : ""}`),
  get: (id: string) => api.get<WarehouseItem>(`/warehouse/${id}`),
  create: (payload: { drug: string } & Record<string, unknown>) =>
    api.post<WarehouseItem>("/warehouse", payload),
  advance: (id: string) => api.patch<WarehouseItem>(`/warehouse/${id}/advance`),
  hold: (id: string) => api.patch<WarehouseItem>(`/warehouse/${id}/hold`),
  markPhotographed: (id: string) => api.patch<WarehouseItem>(`/warehouse/${id}/photographed`),
};

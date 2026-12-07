import { api } from "../http-client";
import type { Department, LeaveStatus, LeaveType } from "../types";

export interface LeaveRequest {
  id: string;
  code: string;
  employeeId: string | null;
  employee: { id: string; name: string; employeeCode: string } | null;
  requestedById: string | null;
  department: Department | null;
  type: LeaveType;
  fromDate: string;
  toDate: string;
  days: string | null;
  reason: string | null;
  cover: string | null;
  status: LeaveStatus;
  createdAt: string;
  updatedAt: string;
}

// Matches backend/src/leave-requests — "My Leave" (mine=true) vs
// "Leave Management" (mine=false, waiting-first) views.
export const leaveRequestsApi = {
  list: (mine?: boolean) => api.get<LeaveRequest[]>(`/leave-requests${mine ? "?mine=true" : ""}`),
  get: (id: string) => api.get<LeaveRequest>(`/leave-requests/${id}`),
  create: (payload: {
    fromDate: string;
    toDate: string;
    type?: LeaveType;
    department?: Department;
    employeeId?: string;
    days?: string;
    reason?: string;
    cover?: string;
  }) => api.post<LeaveRequest>("/leave-requests", payload),
  setStatus: (id: string, status: LeaveStatus) =>
    api.patch<LeaveRequest>(`/leave-requests/${id}/status`, { status }),
};

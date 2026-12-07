import { api } from "../http-client";
import type { HolidayRequestAction, HolidayType } from "../types";

export interface Holiday {
  id: string;
  date: string;
  name: string;
  office: string | null;
  type: HolidayType;
  approvedNote: string | null;
  createdAt: string;
}

export interface HolidayRequest {
  id: string;
  action: HolidayRequestAction;
  by: string | null;
  date: string | null;
  name: string | null;
  office: string | null;
  type: HolidayType | null;
  createdAt: string;
}

// Matches backend/src/holidays — company calendar + HR-proposed requests that
// Admin approves/rejects.
export const holidaysApi = {
  list: () => api.get<Holiday[]>("/holidays"),
  createHoliday: (payload: { date: string; name: string; office?: string; type?: HolidayType }) =>
    api.post<Holiday>("/holidays", payload),
  removeHoliday: (id: string) => api.delete<{ success: boolean }>(`/holidays/${id}`),

  listRequests: () => api.get<HolidayRequest[]>("/holidays/requests"),
  createRequest: (payload: {
    action: HolidayRequestAction;
    date?: string;
    name?: string;
    office?: string;
    type?: HolidayType;
  }) => api.post<HolidayRequest>("/holidays/requests", payload),
  approveRequest: (id: string) =>
    api.patch<{ success: boolean }>(`/holidays/requests/${id}/approve`),
  rejectRequest: (id: string) => api.patch<{ success: boolean }>(`/holidays/requests/${id}/reject`),
};

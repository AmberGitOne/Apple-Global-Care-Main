import { api } from "../http-client";
import type { AuthenticatedUser, Department, Role } from "../types";

export type UserSummary = Omit<AuthenticatedUser, "employeeId"> & {
  id: string;
  active: boolean;
  employeeId: string | null;
  createdAt: string;
  updatedAt: string;
};

// Matches backend/src/users — admin-only user management (ADMIN/DADMIN/DIT).
export const usersApi = {
  list: () => api.get<UserSummary[]>("/users"),
  get: (id: string) => api.get<UserSummary>(`/users/${id}`),
  create: (payload: {
    email: string;
    password: string;
    name: string;
    role: Role;
    department?: Department;
    jobTitle?: string;
  }) => api.post<UserSummary>("/users", payload),
  update: (id: string, payload: Partial<Omit<UserSummary, "id">>) =>
    api.patch<UserSummary>(`/users/${id}`, payload),
  deactivate: (id: string) => api.patch<UserSummary>(`/users/${id}/deactivate`),
  remove: (id: string) => api.delete<{ success: boolean }>(`/users/${id}`),
};

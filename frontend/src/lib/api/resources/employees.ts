import { api } from "../http-client";
import type { Department, EmploymentStatus } from "../types";

export interface Employee {
  id: string;
  userId: string | null;
  employeeCode: string;
  name: string;
  department: Department;
  dateOfJoining: string | null;
  salary: string | null;
  leaveBalance: string | null;
  status: EmploymentStatus;
  docsComplete: boolean;
  benefits: string[];
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeKpis {
  onPayroll: number;
  onProbation: number;
  missingDocs: number;
}

// Mirrors backend/src/employees/dto/create-employee.dto.ts exactly. The
// backend's global ValidationPipe has forbidNonWhitelisted:true, so sending
// any field CreateEmployeeDto doesn't declare (e.g. docsComplete, which only
// UpdateEmployeeDto adds) is rejected with a 400 — this type exists so that
// mistake is caught at compile time instead of at the API call.
export interface CreateEmployeePayload {
  userId?: string;
  name: string;
  department: Department;
  dateOfJoining?: string;
  salary?: string;
  leaveBalance?: string;
  status?: EmploymentStatus;
  benefits?: string[];
}

// Mirrors backend/src/employees/dto/update-employee.dto.ts (CreateEmployeeDto,
// all fields optional, plus docsComplete).
export type UpdateEmployeePayload = Partial<CreateEmployeePayload> & { docsComplete?: boolean };

// Matches backend/src/employees — restricted to ADMIN/DADMIN on the backend.
export const employeesApi = {
  list: (department?: Department) =>
    api.get<Employee[]>(`/employees${department ? `?department=${department}` : ""}`),
  kpis: () => api.get<EmployeeKpis>("/employees/kpis"),
  get: (id: string) => api.get<Employee>(`/employees/${id}`),
  create: (payload: CreateEmployeePayload) => api.post<Employee>("/employees", payload),
  update: (id: string, payload: UpdateEmployeePayload) =>
    api.patch<Employee>(`/employees/${id}`, payload),
};

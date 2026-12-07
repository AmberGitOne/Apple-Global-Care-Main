import type { Department, EmploymentStatus } from "@/lib/api";

// Department options in the same order as the legacy <select id="em-dept"> in
// extracted/screens/employees.html, re-keyed onto the backend's Department enum.
// Note: the legacy form also offers "SBU" as a department option, which has no
// equivalent in the backend's Department enum (SBU is a Role, not a
// Department) — omitted here since it would fail backend validation.
export const DEPARTMENT_OPTIONS: Department[] = [
  "SUPPORT",
  "SALES",
  "MARKETING",
  "DIGITAL",
  "DESIGN",
  "PROCESSING",
  "SHIPPING",
  "WAREHOUSE",
  "SOURCING",
  "PHARMACY",
  "QUALITY",
  "ACCOUNTS",
  "IT",
  "HR_ADMIN",
];

export const DEPARTMENT_LABEL: Record<Department, string> = {
  SALES: "Sales",
  MARKETING: "Marketing",
  SUPPORT: "Support",
  PROCESSING: "Processing",
  SHIPPING: "Shipping",
  PHARMACY: "Pharmacy",
  QUALITY: "Quality & regulatory",
  ACCOUNTS: "Accounts",
  LEGAL: "Legal",
  HR_ADMIN: "HR & admin",
  DIGITAL: "Digital marketing",
  DESIGN: "Design",
  WAREHOUSE: "Warehouse",
  SOURCING: "Sourcing",
  IT: "IT & systems",
};

export const STATUS_OPTIONS: EmploymentStatus[] = ["CONFIRMED", "PROBATION", "NOTICE_PERIOD"];

export const STATUS_LABEL: Record<EmploymentStatus, string> = {
  CONFIRMED: "Confirmed",
  PROBATION: "On probation",
  NOTICE_PERIOD: "Notice period",
};

export const STATUS_TAG_CLASS: Record<EmploymentStatus, string> = {
  CONFIRMED: "t-green",
  PROBATION: "t-amber",
  NOTICE_PERIOD: "t-grey",
};

// Benefit catalogue + tag colours — ported verbatim from the legacy runtime's
// BENEFITS/BENTAG (frontend/src/lib/legacy/runtime.js). The backend models
// `benefits` as a free-text string[] (Prisma String[]) rather than its own
// enum, so this list is purely a frontend convenience for the "+ Add" picker.
export const BENEFITS = [
  "PF",
  "Insurance",
  "Med-claim",
  "Term plan",
  "Gratuity",
  "Personal accident",
  "ESI",
  "Transport allowance",
];

export const BENEFIT_TAG_CLASS: Record<string, string> = {
  PF: "t-blue",
  Insurance: "t-cyan",
  "Med-claim": "t-green",
  "Term plan": "t-violet",
  Gratuity: "t-amber",
  "Personal accident": "t-grey",
  ESI: "t-grey",
  "Transport allowance": "t-grey",
};

// Mirrors backend/prisma/schema.prisma enums exactly. Kept as plain string
// unions (not TS enums) so they serialise identically to what the API sends.

export type Role =
  | "ADMIN" | "SBU" | "DSALES" | "DMKT" | "DDIGITAL" | "DDESIGN" | "DSUPPORT"
  | "DPROC" | "DSHIP" | "DWH" | "DSOURCE" | "DPHARM" | "DQUAL" | "DACCT"
  | "DLEGAL" | "DIT" | "DADMIN";

export type Department =
  | "SALES" | "MARKETING" | "SUPPORT" | "PROCESSING" | "SHIPPING" | "PHARMACY"
  | "QUALITY" | "ACCOUNTS" | "LEGAL" | "HR_ADMIN" | "DIGITAL" | "DESIGN"
  | "WAREHOUSE" | "SOURCING" | "IT";

export type TicketFolder = "INBOX" | "SENT" | "DRAFTS" | "SPAM" | "TRASH" | "CLOSED";
export type TicketPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type TicketChannel = "EMAIL" | "WHATSAPP" | "WEB_FORM" | "PHONE" | "CHAT";
export type MessageSide = "IN" | "OUT" | "NOTE";
// Deal pipeline (Open -> Answered -> Quotation Sent -> Follow-up -> Deal
// Closed), tracked independently of `folder`/`unread` — see
// backend/prisma/schema.prisma's TicketStatus enum.
export type TicketStatus = "OPEN" | "ANSWERED" | "QUOTATION_SENT" | "FOLLOW_UP" | "DEAL_CLOSED";

export type RfqLineState = "IN" | "WAITING" | "DECLINED";
export type QuoteStatus = "DRAFT" | "SENT" | "ACCEPTED" | "EXPIRED";
export type PrescriptionStatus = "QUEUE" | "RELEASED" | "REJECTED";
export type PrescriptionQueryState = "WAITING" | "ANSWERED";
export type OrderPaymentStatus = "PAID" | "PART_PAID" | "AWAITING_PAYMENT" | "OVERDUE";
export type QaStatus = "REVIEW" | "READY" | "QUARANTINE" | "RELEASED";
export type DeviationSeverity = "MINOR" | "MAJOR" | "CRITICAL";
export type SupplierStatus = "APPROVED" | "ON_HOLD" | "UNDER_REVIEW" | "BLOCKED";
export type WarehouseStatus = "QUEUED" | "PICKING" | "PICKED" | "PACKED" | "HELD" | "QA" | "GONE";
export type EmploymentStatus = "CONFIRMED" | "PROBATION" | "NOTICE_PERIOD";
export type LeaveType = "EARNED" | "SICK" | "CASUAL" | "LOSS_OF_PAY" | "UNPAID";
export type LeaveStatus = "WAITING" | "APPROVED" | "REJECTED" | "RECORDED" | "LOSS_OF_PAY_APPROVED";
export type HolidayType = "COMPANY_WIDE" | "NATIONAL" | "EMERGENCY_CLOSURE" | "FLOATING";
export type HolidayRequestAction = "ADD" | "EDIT" | "REMOVE";

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  initials: string;
  role: Role;
  department: Department | null;
  jobTitle: string | null;
  employeeId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

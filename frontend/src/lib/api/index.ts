// Barrel export for the whole typed API client layer. Import from "@/lib/api"
// anywhere in the app, e.g.:
//   import { ticketsApi, ordersApi } from "@/lib/api";
export { api, apiFetch, ApiError } from "./http-client";
export type { ApiEnvelope, ApiErrorBody } from "./http-client";
export { API_BASE_URL } from "./config";
export * from "./types";

export { authApi } from "./resources/auth";
export type { LoginPayload, RegisterPayload } from "./resources/auth";

export { ticketsApi, fetchAttachmentBlobUrl } from "./resources/tickets";
export type { Ticket, TicketMessage, TicketAttachment, CreateTicketPayload, QueryTicketsParams } from "./resources/tickets";

export { labelsApi } from "./resources/labels";
export type { Label } from "./resources/labels";

export { routingRulesApi } from "./resources/routing-rules";
export type { RoutingRule } from "./resources/routing-rules";

export { slaTargetsApi } from "./resources/sla-targets";
export type { SlaTarget } from "./resources/sla-targets";

export { notificationsApi } from "./resources/notifications";
export type { Notification } from "./resources/notifications";

export { patientCasesApi } from "./resources/patient-cases";
export type { PatientCase, PatientCaseDetail, CaseTimelineEntry } from "./resources/patient-cases";

export { rfqsApi } from "./resources/rfqs";
export type { Rfq, RfqLine, RfqLogEntry } from "./resources/rfqs";

export { quotesApi } from "./resources/quotes";
export type { Quote, QuoteOption, QuoteLogEntry } from "./resources/quotes";

export { prescriptionsApi } from "./resources/prescriptions";
export type { Prescription, PrescriptionCheck, PrescriptionQuery } from "./resources/prescriptions";

export { ordersApi } from "./resources/orders";
export type { Order, OrderLogEntry } from "./resources/orders";

export { qaReleasesApi } from "./resources/qa-releases";
export type { QaRelease, QaCheck } from "./resources/qa-releases";

export { deviationsApi } from "./resources/deviations";
export type { Deviation } from "./resources/deviations";

export { customerAccountsApi } from "./resources/customer-accounts";
export type {
  CustomerAccount,
  CustomerAccountKpis,
  CustomerAccountStatus,
  LicenceStatus,
  CreateCustomerAccountPayload,
  UpdateCustomerAccountPayload,
  QueryCustomerAccountsParams,
} from "./resources/customer-accounts";

export { suppliersApi } from "./resources/suppliers";
export type { Supplier, SupplierCertificate, QuerySuppliersParams } from "./resources/suppliers";

export { warehouseApi } from "./resources/warehouse";
export type { WarehouseItem } from "./resources/warehouse";

export { coldChainApi } from "./resources/cold-chain";
export type { ColdChainShipment } from "./resources/cold-chain";

export { employeesApi } from "./resources/employees";
export type { Employee, EmployeeKpis } from "./resources/employees";

export { leaveRequestsApi } from "./resources/leave-requests";
export type { LeaveRequest } from "./resources/leave-requests";

export { holidaysApi } from "./resources/holidays";
export type { Holiday, HolidayRequest } from "./resources/holidays";

export { settingsApi } from "./resources/settings";

export { usersApi } from "./resources/users";
export type { UserSummary } from "./resources/users";

export { documentsApi } from "./resources/documents";
export type {
  CommercialDocument,
  CommercialDocType,
  CommercialDocStatus,
  DocumentLineItem,
  CreateDocumentPayload,
  UpdateDocumentPayload,
  QueryDocumentsParams,
  SendDocumentPayload,
} from "./resources/documents";

export { emailApi } from "./resources/email";
export type { EmailAccount } from "./resources/email";

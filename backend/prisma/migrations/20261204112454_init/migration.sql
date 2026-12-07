-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'SBU', 'DSALES', 'DMKT', 'DDIGITAL', 'DDESIGN', 'DSUPPORT', 'DPROC', 'DSHIP', 'DWH', 'DSOURCE', 'DPHARM', 'DQUAL', 'DACCT', 'DLEGAL', 'DIT', 'DADMIN');

-- CreateEnum
CREATE TYPE "Department" AS ENUM ('SALES', 'MARKETING', 'SUPPORT', 'PROCESSING', 'SHIPPING', 'PHARMACY', 'QUALITY', 'ACCOUNTS', 'LEGAL', 'HR_ADMIN', 'DIGITAL', 'DESIGN', 'WAREHOUSE', 'SOURCING', 'IT');

-- CreateEnum
CREATE TYPE "TicketFolder" AS ENUM ('INBOX', 'SENT', 'DRAFTS', 'SPAM', 'TRASH', 'CLOSED');

-- CreateEnum
CREATE TYPE "TicketPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "TicketChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'WEB_FORM', 'PHONE', 'CHAT');

-- CreateEnum
CREATE TYPE "MessageSide" AS ENUM ('IN', 'OUT', 'NOTE');

-- CreateEnum
CREATE TYPE "RfqLineState" AS ENUM ('IN', 'WAITING', 'DECLINED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PrescriptionStatus" AS ENUM ('QUEUE', 'RELEASED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PrescriptionQueryState" AS ENUM ('WAITING', 'ANSWERED');

-- CreateEnum
CREATE TYPE "OrderPaymentStatus" AS ENUM ('PAID', 'PART_PAID', 'AWAITING_PAYMENT', 'OVERDUE');

-- CreateEnum
CREATE TYPE "QaStatus" AS ENUM ('REVIEW', 'READY', 'QUARANTINE', 'RELEASED');

-- CreateEnum
CREATE TYPE "DeviationSeverity" AS ENUM ('MINOR', 'MAJOR', 'CRITICAL');

-- CreateEnum
CREATE TYPE "SupplierStatus" AS ENUM ('APPROVED', 'ON_HOLD', 'UNDER_REVIEW', 'BLOCKED');

-- CreateEnum
CREATE TYPE "WarehouseStatus" AS ENUM ('QUEUED', 'PICKING', 'PICKED', 'PACKED', 'HELD', 'QA', 'GONE');

-- CreateEnum
CREATE TYPE "EmploymentStatus" AS ENUM ('CONFIRMED', 'PROBATION', 'NOTICE_PERIOD');

-- CreateEnum
CREATE TYPE "LeaveType" AS ENUM ('EARNED', 'SICK', 'CASUAL', 'LOSS_OF_PAY', 'UNPAID');

-- CreateEnum
CREATE TYPE "LeaveStatus" AS ENUM ('WAITING', 'APPROVED', 'REJECTED', 'RECORDED', 'LOSS_OF_PAY_APPROVED');

-- CreateEnum
CREATE TYPE "HolidayType" AS ENUM ('COMPANY_WIDE', 'NATIONAL', 'EMERGENCY_CLOSURE', 'FLOATING');

-- CreateEnum
CREATE TYPE "HolidayRequestAction" AS ENUM ('ADD', 'EDIT', 'REMOVE');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "department" "Department",
    "jobTitle" TEXT,
    "employeeId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "meta" JSONB,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "fromName" TEXT NOT NULL,
    "fromKind" TEXT,
    "subject" TEXT NOT NULL,
    "preview" TEXT,
    "channel" "TicketChannel" NOT NULL,
    "desk" "Department",
    "folder" "TicketFolder" NOT NULL DEFAULT 'INBOX',
    "priority" "TicketPriority" NOT NULL DEFAULT 'NORMAL',
    "unread" BOOLEAN NOT NULL DEFAULT true,
    "starred" BOOLEAN NOT NULL DEFAULT false,
    "hasAttachment" BOOLEAN NOT NULL DEFAULT false,
    "escalatedTo" TEXT,
    "pendingAttachment" TEXT,
    "ownerId" TEXT,
    "caseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_messages" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "authorId" TEXT,
    "side" "MessageSide" NOT NULL,
    "channel" "TicketChannel",
    "body" TEXT NOT NULL,
    "isNote" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labels" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "colour" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "labels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_labels" (
    "ticketId" TEXT NOT NULL,
    "labelId" TEXT NOT NULL,

    CONSTRAINT "ticket_labels_pkey" PRIMARY KEY ("ticketId","labelId")
);

-- CreateTable
CREATE TABLE "routing_rules" (
    "id" TEXT NOT NULL,
    "keywords" TEXT NOT NULL,
    "desk" "Department" NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sla_targets" (
    "id" TEXT NOT NULL,
    "desk" "Department" NOT NULL,
    "firstReply" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sla_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT,
    "goTo" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_cases" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "drug" TEXT NOT NULL,
    "destination" TEXT,
    "managerId" TEXT,
    "stage" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_timeline_entries" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "colour" TEXT,
    "title" TEXT NOT NULL,
    "tag" TEXT,
    "detail" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_timeline_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rfqs" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "drug" TEXT NOT NULL,
    "spec" TEXT,
    "quantity" TEXT,
    "neededBy" TEXT,
    "destination" TEXT,
    "storage" TEXT,
    "caseId" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rfqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rfq_lines" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "partner" TEXT,
    "maker" TEXT,
    "pack" TEXT,
    "batch" TEXT,
    "expiry" TEXT,
    "available" TEXT,
    "landedCost" DOUBLE PRECISION,
    "leadDays" TEXT,
    "rating" TEXT,
    "flag" TEXT,
    "note" TEXT,
    "state" "RfqLineState" NOT NULL DEFAULT 'WAITING',
    "selected" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "rfq_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rfq_log_entries" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "by" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rfq_log_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "patientName" TEXT,
    "drug" TEXT,
    "caseId" TEXT,
    "status" "QuoteStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_options" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "origin" TEXT,
    "leadDays" TEXT,
    "landedCost" DOUBLE PRECISION,
    "fee" DOUBLE PRECISION,
    "shown" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "quote_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_log_entries" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "by" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_log_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "dob" TEXT,
    "mrn" TEXT,
    "country" TEXT,
    "drug" TEXT NOT NULL,
    "dose" TEXT,
    "diagnosis" TEXT,
    "hospital" TEXT,
    "department" TEXT,
    "prescriber" TEXT,
    "prescriberReg" TEXT,
    "prescribedOn" TEXT,
    "receivedAt" TEXT,
    "tag" TEXT,
    "slaBreached" BOOLEAN NOT NULL DEFAULT false,
    "caseId" TEXT,
    "status" "PrescriptionStatus" NOT NULL DEFAULT 'QUEUE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription_checks" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "detail" TEXT,
    "passed" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "prescription_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription_queries" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "sentAt" TEXT,
    "state" "PrescriptionQueryState" NOT NULL DEFAULT 'WAITING',
    "answer" TEXT,

    CONSTRAINT "prescription_queries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "drug" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "country" TEXT,
    "coldChain" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "dueDate" TEXT,
    "timeLeft" TEXT,
    "atRisk" BOOLEAN NOT NULL DEFAULT false,
    "payment" "OrderPaymentStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "ownerName" TEXT,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "value" TEXT,
    "hold" TEXT,
    "caseId" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_log_entries" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "by" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_log_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qa_releases" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "product" TEXT NOT NULL,
    "batch" TEXT NOT NULL,
    "supplierName" TEXT,
    "expiry" TEXT,
    "tempReading" TEXT,
    "tempInRange" BOOLEAN NOT NULL DEFAULT true,
    "handlingRange" TEXT,
    "forWhom" TEXT,
    "receivedBy" TEXT,
    "signedBy" TEXT,
    "waitingFor" TEXT,
    "status" "QaStatus" NOT NULL DEFAULT 'REVIEW',
    "quarantineReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qa_releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qa_checks" (
    "id" TEXT NOT NULL,
    "qaReleaseId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "detail" TEXT,
    "passed" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "qa_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deviations" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "qaReleaseId" TEXT,
    "batch" TEXT,
    "what" TEXT NOT NULL,
    "severity" "DeviationSeverity" NOT NULL DEFAULT 'MINOR',
    "state" TEXT NOT NULL DEFAULT 'Investigation',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deviations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "country" TEXT,
    "city" TEXT,
    "regNumber" TEXT,
    "contact" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "terms" TEXT,
    "currency" TEXT,
    "leadTimeDays" TEXT,
    "status" "SupplierStatus" NOT NULL DEFAULT 'UNDER_REVIEW',
    "rating" TEXT,
    "lastAudit" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_certificates" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "number" TEXT,
    "body" TEXT,
    "issuedOn" TEXT,
    "expiresOn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplier_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_items" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "patientName" TEXT,
    "drug" TEXT NOT NULL,
    "batch" TEXT,
    "expiry" TEXT,
    "location" TEXT,
    "quantity" TEXT,
    "fefoCheck" TEXT,
    "status" "WarehouseStatus" NOT NULL DEFAULT 'QUEUED',
    "coldChain" BOOLEAN NOT NULL DEFAULT false,
    "altBatch" TEXT,
    "altExpiry" TEXT,
    "altLocation" TEXT,
    "photographed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouse_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cold_chain_shipments" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "code" TEXT NOT NULL,
    "origin" TEXT,
    "destination" TEXT,
    "loggerCode" TEXT,
    "excursionState" TEXT,
    "decision" TEXT,
    "capaRequired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cold_chain_shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "employeeCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" "Department" NOT NULL,
    "dateOfJoining" TEXT,
    "salary" TEXT,
    "leaveBalance" TEXT,
    "status" "EmploymentStatus" NOT NULL DEFAULT 'CONFIRMED',
    "docsComplete" BOOLEAN NOT NULL DEFAULT false,
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_requests" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "employeeId" TEXT,
    "requestedById" TEXT,
    "department" "Department",
    "type" "LeaveType" NOT NULL DEFAULT 'EARNED',
    "fromDate" TEXT NOT NULL,
    "toDate" TEXT NOT NULL,
    "days" TEXT,
    "reason" TEXT,
    "cover" TEXT,
    "status" "LeaveStatus" NOT NULL DEFAULT 'WAITING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leave_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holidays" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "office" TEXT,
    "type" "HolidayType" NOT NULL DEFAULT 'NATIONAL',
    "approvedNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holiday_requests" (
    "id" TEXT NOT NULL,
    "action" "HolidayRequestAction" NOT NULL,
    "by" TEXT,
    "date" TEXT,
    "name" TEXT,
    "office" TEXT,
    "type" "HolidayType",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "holiday_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_employeeId_key" ON "users"("employeeId");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");

-- CreateIndex
CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entityId_idx" ON "audit_logs"("entity", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "tickets_code_key" ON "tickets"("code");

-- CreateIndex
CREATE INDEX "tickets_folder_desk_idx" ON "tickets"("folder", "desk");

-- CreateIndex
CREATE INDEX "tickets_priority_idx" ON "tickets"("priority");

-- CreateIndex
CREATE INDEX "ticket_messages_ticketId_idx" ON "ticket_messages"("ticketId");

-- CreateIndex
CREATE UNIQUE INDEX "labels_name_key" ON "labels"("name");

-- CreateIndex
CREATE UNIQUE INDEX "sla_targets_desk_key" ON "sla_targets"("desk");

-- CreateIndex
CREATE INDEX "notifications_userId_read_idx" ON "notifications"("userId", "read");

-- CreateIndex
CREATE UNIQUE INDEX "patient_cases_code_key" ON "patient_cases"("code");

-- CreateIndex
CREATE INDEX "case_timeline_entries_caseId_idx" ON "case_timeline_entries"("caseId");

-- CreateIndex
CREATE UNIQUE INDEX "rfqs_code_key" ON "rfqs"("code");

-- CreateIndex
CREATE INDEX "rfq_lines_rfqId_idx" ON "rfq_lines"("rfqId");

-- CreateIndex
CREATE INDEX "rfq_log_entries_rfqId_idx" ON "rfq_log_entries"("rfqId");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_code_key" ON "quotes"("code");

-- CreateIndex
CREATE INDEX "quote_options_quoteId_idx" ON "quote_options"("quoteId");

-- CreateIndex
CREATE INDEX "quote_log_entries_quoteId_idx" ON "quote_log_entries"("quoteId");

-- CreateIndex
CREATE UNIQUE INDEX "prescriptions_code_key" ON "prescriptions"("code");

-- CreateIndex
CREATE INDEX "prescription_checks_prescriptionId_idx" ON "prescription_checks"("prescriptionId");

-- CreateIndex
CREATE INDEX "prescription_queries_prescriptionId_idx" ON "prescription_queries"("prescriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "orders_code_key" ON "orders"("code");

-- CreateIndex
CREATE INDEX "orders_stage_idx" ON "orders"("stage");

-- CreateIndex
CREATE INDEX "order_log_entries_orderId_idx" ON "order_log_entries"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "qa_releases_orderId_key" ON "qa_releases"("orderId");

-- CreateIndex
CREATE INDEX "qa_checks_qaReleaseId_idx" ON "qa_checks"("qaReleaseId");

-- CreateIndex
CREATE UNIQUE INDEX "deviations_code_key" ON "deviations"("code");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_code_key" ON "suppliers"("code");

-- CreateIndex
CREATE INDEX "supplier_certificates_supplierId_idx" ON "supplier_certificates"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_items_orderId_key" ON "warehouse_items"("orderId");

-- CreateIndex
CREATE INDEX "warehouse_items_status_idx" ON "warehouse_items"("status");

-- CreateIndex
CREATE UNIQUE INDEX "cold_chain_shipments_orderId_key" ON "cold_chain_shipments"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "cold_chain_shipments_code_key" ON "cold_chain_shipments"("code");

-- CreateIndex
CREATE UNIQUE INDEX "employees_userId_key" ON "employees"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "employees_employeeCode_key" ON "employees"("employeeCode");

-- CreateIndex
CREATE UNIQUE INDEX "leave_requests_code_key" ON "leave_requests"("code");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_labels" ADD CONSTRAINT "ticket_labels_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_labels" ADD CONSTRAINT "ticket_labels_labelId_fkey" FOREIGN KEY ("labelId") REFERENCES "labels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_cases" ADD CONSTRAINT "patient_cases_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_timeline_entries" ADD CONSTRAINT "case_timeline_entries_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rfqs" ADD CONSTRAINT "rfqs_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rfq_lines" ADD CONSTRAINT "rfq_lines_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rfq_log_entries" ADD CONSTRAINT "rfq_log_entries_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_options" ADD CONSTRAINT "quote_options_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_log_entries" ADD CONSTRAINT "quote_log_entries_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription_checks" ADD CONSTRAINT "prescription_checks_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "prescriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription_queries" ADD CONSTRAINT "prescription_queries_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "prescriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "patient_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_log_entries" ADD CONSTRAINT "order_log_entries_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qa_releases" ADD CONSTRAINT "qa_releases_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qa_checks" ADD CONSTRAINT "qa_checks_qaReleaseId_fkey" FOREIGN KEY ("qaReleaseId") REFERENCES "qa_releases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deviations" ADD CONSTRAINT "deviations_qaReleaseId_fkey" FOREIGN KEY ("qaReleaseId") REFERENCES "qa_releases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_certificates" ADD CONSTRAINT "supplier_certificates_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_items" ADD CONSTRAINT "warehouse_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cold_chain_shipments" ADD CONSTRAINT "cold_chain_shipments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

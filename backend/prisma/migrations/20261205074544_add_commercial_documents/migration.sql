-- CreateEnum
CREATE TYPE "CommercialDocType" AS ENUM ('PROFORMA_INVOICE', 'PURCHASE_ORDER');

-- CreateEnum
CREATE TYPE "CommercialDocStatus" AS ENUM ('DRAFT', 'SENT');

-- CreateTable
CREATE TABLE "commercial_documents" (
    "id" TEXT NOT NULL,
    "type" "CommercialDocType" NOT NULL,
    "docNumber" TEXT NOT NULL,
    "status" "CommercialDocStatus" NOT NULL DEFAULT 'DRAFT',
    "partyName" TEXT NOT NULL,
    "partyAddress" TEXT,
    "partyEmail" TEXT,
    "partyGstin" TEXT,
    "partyState" TEXT,
    "placeOfSupply" TEXT,
    "dueDate" TEXT,
    "terms" TEXT,
    "lineItems" JSONB NOT NULL,
    "shipping" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advancePaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amountInWords" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "sentAt" TIMESTAMP(3),
    "sentTo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "commercial_documents_docNumber_key" ON "commercial_documents"("docNumber");

-- CreateIndex
CREATE INDEX "commercial_documents_type_status_idx" ON "commercial_documents"("type", "status");

-- AddForeignKey
ALTER TABLE "commercial_documents" ADD CONSTRAINT "commercial_documents_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

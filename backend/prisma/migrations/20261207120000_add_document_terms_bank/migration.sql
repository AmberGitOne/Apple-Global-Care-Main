-- AlterTable
ALTER TABLE "commercial_documents" ADD COLUMN "paymentTerms" TEXT,
ADD COLUMN "deliveryTerms" TEXT,
ADD COLUMN "priceBasis" TEXT,
ADD COLUMN "samplesTerms" TEXT,
ADD COLUMN "documentsOnOrder" TEXT,
ADD COLUMN "termsAndConditions" TEXT,
ADD COLUMN "bankName" TEXT,
ADD COLUMN "bankAccount" TEXT,
ADD COLUMN "bankIfsc" TEXT;
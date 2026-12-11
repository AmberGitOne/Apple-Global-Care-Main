-- This migration documents schema changes that were already applied directly
-- against the live database in an earlier session (via `prisma db push`,
-- which updates the database but never writes a migration file) — the Gmail
-- OAuth / mail-sync feature's EmailAccount model, Ticket.status deal-pipeline
-- column, and Ticket<->EmailAccount link. Recreated here as a proper,
-- checked-in migration file purely so Prisma's migration history matches
-- what the database actually has; it is marked `migrate resolve --applied`
-- immediately after being added (never executed against the database by
-- `migrate dev`, since all of this already exists there).

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'ANSWERED', 'QUOTATION_SENT', 'FOLLOW_UP', 'DEAL_CLOSED');

-- CreateTable
CREATE TABLE "email_accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailAddress" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiry" TIMESTAMP(3) NOT NULL,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_accounts_userId_key" ON "email_accounts"("userId");

-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "emailAccountId" TEXT,
ADD COLUMN     "gmailMessageId" TEXT,
ADD COLUMN     "status" "TicketStatus" NOT NULL DEFAULT 'OPEN';

-- CreateIndex
CREATE UNIQUE INDEX "tickets_gmailMessageId_key" ON "tickets"("gmailMessageId");

-- CreateIndex
CREATE INDEX "tickets_status_idx" ON "tickets"("status");

-- AddForeignKey
ALTER TABLE "email_accounts" ADD CONSTRAINT "email_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_emailAccountId_fkey" FOREIGN KEY ("emailAccountId") REFERENCES "email_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

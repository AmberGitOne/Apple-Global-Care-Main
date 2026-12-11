-- AlterTable
ALTER TABLE "tickets" ADD COLUMN "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "tickets_lastMessageAt_idx" ON "tickets"("lastMessageAt");

-- Backfill: every existing ticket's lastMessageAt should reflect the actual
-- time its most recent real message (reply/inbound mail) arrived, not the
-- column's own just-added default of "now". Internal notes are excluded
-- (isNote = false) since a note isn't a message the customer sent or
-- received — same rule tickets.service.ts's addMessage() applies going
-- forward. Tickets with no messages at all fall back to their createdAt.
UPDATE "tickets" t
SET "lastMessageAt" = COALESCE(
  (SELECT MAX(m."sentAt") FROM "ticket_messages" m WHERE m."ticketId" = t."id" AND m."isNote" = false),
  t."createdAt"
);

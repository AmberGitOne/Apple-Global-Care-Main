"use client";

import DocumentsListCard from "@/components/screens/documents/DocumentsListCard";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";

/**
 * Real, API-backed replacement for the legacy "quotes" screen (Quotes &
 * Proforma tab). Provides the "New Proforma Invoice" button and a list of
 * existing Proforma Invoices that can be previewed and emailed.
 */
export default function QuotesScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <DocumentsListCard type="PROFORMA_INVOICE" />
      <DocumentsListCard type="QUOTATION" />
    </div>
  );
}
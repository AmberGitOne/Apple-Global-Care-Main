"use client";

import FinanceStaticRow from "./FinanceStaticRow";
import FinanceStaticStack from "./FinanceStaticStack";
import DocumentsListCard from "@/components/screens/documents/DocumentsListCard";

/**
 * Real, API-backed replacement for the legacy "finance" screen (Finance ›
 * Invoicing, payables & margin). The KPI row and the existing
 * "Receivables"/"Landed cost"/"Partner payables"/etc cards stay as static
 * demo content (ported verbatim from extracted/screens/finance.html — no
 * backend module tracks receivables ageing or FX exposure yet). What's new
 * and live is the "Proforma Invoice templates" card: create a PI from the
 * company's PI template, preview the generated PDF and email it to the
 * customer in one click (backend/src/documents).
 */
export default function FinanceScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <FinanceStaticRow />
      <DocumentsListCard type="PROFORMA_INVOICE" />
      <FinanceStaticStack />
    </div>
  );
}

"use client";

import PurchasingStaticRow from "./PurchasingStaticRow";
import PurchasingStaticStack from "./PurchasingStaticStack";
import DocumentsListCard from "@/components/screens/documents/DocumentsListCard";

/**
 * Real, API-backed replacement for the legacy "purchasing" screen (Supply
 * chain › Purchase orders & committed spend). The KPI row and the existing
 * "Purchase orders"/"Arriving next"/etc cards stay as static demo content
 * (ported verbatim from extracted/screens/purchasing.html — no backend
 * module tracks committed spend or shipment ETAs yet). What's new and live
 * is the "Purchase Order templates" card: create a PO from the company's PO
 * template, preview the generated PDF and email it to the supplier in one
 * click (backend/src/documents).
 */
export default function PurchasingScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <PurchasingStaticRow />
      <DocumentsListCard type="PURCHASE_ORDER" />
      <PurchasingStaticStack />
    </div>
  );
}

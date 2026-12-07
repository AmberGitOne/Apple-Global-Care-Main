import type { CommercialDocType, CommercialDocStatus } from "@/lib/api";

export const DOC_TYPE_LABEL: Record<CommercialDocType, string> = {
  PROFORMA_INVOICE: "Proforma Invoice",
  PURCHASE_ORDER: "Purchase Order",
  QUOTATION: "Quotation",
};

export const DOC_TYPE_PREFIX: Record<CommercialDocType, string> = {
  PROFORMA_INVOICE: "PI",
  PURCHASE_ORDER: "PO",
  QUOTATION: "QT",
};

export const STATUS_LABEL: Record<CommercialDocStatus, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
};

export const STATUS_TAG_CLASS: Record<CommercialDocStatus, string> = {
  DRAFT: "t-grey",
  SENT: "t-green",
};

export const CURRENCIES = ["$", "€", "£", "₹", "¥"];

export function formatMoney(currency: string, value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${currency}${Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function lineItemTotal(quantity: number, pricePerUnit: number): number {
  return quantity * pricePerUnit;
}

/** Grand total including per-line GST, matching the PDF's totals box. */
export function documentTotal(doc: {
  lineItems: { quantity: number; pricePerUnit: number; gstRate?: number }[];
  shipping: number;
  advancePaid: number;
}): number {
  const subTotal = doc.lineItems.reduce((sum, li) => sum + lineItemTotal(li.quantity, li.pricePerUnit), 0);
  const tax = doc.lineItems.reduce(
    (sum, li) => sum + (lineItemTotal(li.quantity, li.pricePerUnit) * (li.gstRate ?? 0)) / 100,
    0,
  );
  return subTotal + tax + doc.shipping - doc.advancePaid;
}

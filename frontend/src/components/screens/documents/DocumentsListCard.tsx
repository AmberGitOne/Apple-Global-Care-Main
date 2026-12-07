"use client";

import { useState } from "react";
import { type CommercialDocType } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { useDocuments } from "./useDocuments";
import DocumentComposerModal from "./DocumentComposerModal";
import ExistingDocumentModal from "./ExistingDocumentModal";
import { DOC_TYPE_LABEL, STATUS_LABEL, STATUS_TAG_CLASS, formatMoney, documentTotal } from "./document-constants";

/**
 * Live "generated documents" card — the PI/PO template feature. Shown on the
 * Finance screen (type=PROFORMA_INVOICE) and the Purchasing screen
 * (type=PURCHASE_ORDER): lists every PI/PO created from the template, with
 * a one-click "New …" button that opens DocumentComposerModal to fill in
 * the template, preview the rendered PDF and send it to the customer or
 * supplier by email.
 */
export default function DocumentsListCard({ type }: { type: CommercialDocType }) {
  const d = useDocuments(type);
  const [composerOpen, setComposerOpen] = useState(false);
  const [reopenId, setReopenId] = useState<string | null>(null);
  const label = DOC_TYPE_LABEL[type];
  const partyColumnLabel = type === "PURCHASE_ORDER" ? "Supplier" : "Customer";

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts: stops this card's
    // own New…/Open/‹›-paging clicks from falling into the legacy runtime's
    // generic "add a row" catch-all, without blocking any real [data-go]
    // navigation (this card has none, but the helper is still correct here).
    <div className="card" onClick={stopGenericAction}>
      <div className="ch">
        <h2>{label} templates</h2>
        <span className="sub">generate, preview and email a {label.toLowerCase()} in one go</span>
        <input
          type="search"
          value={d.query}
          onChange={(e) => d.setQuery(e.target.value)}
          placeholder={`Search ${label.toLowerCase()}s by number or ${partyColumnLabel.toLowerCase()}`}
          aria-label={`Search ${label.toLowerCase()}s`}
          style={{ marginLeft: "auto", height: 30, width: 260, font: "inherit", fontSize: 12.5, border: "1px solid #dde3ec", borderRadius: 8, padding: "0 10px" }}
        />
        <span className="act" onClick={() => setComposerOpen(true)}>New {label}</span>
      </div>

      <table className="roomy">
        <thead>
          <tr>
            <th>{type === "PURCHASE_ORDER" ? "Order" : type === "QUOTATION" ? "Quotation" : "Invoice"}</th>
            <th>{partyColumnLabel}</th>
            <th>Created</th>
            <th className="num">Total</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {d.loading && (
            <tr><td colSpan={6} className="dim" style={{ padding: 22, textAlign: "center" }}>Loading…</td></tr>
          )}
          {!d.loading && d.error && (
            <tr><td colSpan={6} style={{ padding: 22, textAlign: "center", color: "#9c2c2c" }}>{d.error}</td></tr>
          )}
          {!d.loading && !d.error && d.items.length === 0 && d.query.trim() && (
            <tr><td colSpan={6} className="dim" style={{ padding: 22, textAlign: "center" }}>
              No {label.toLowerCase()}s match &ldquo;{d.query.trim()}&rdquo;.
            </td></tr>
          )}
          {!d.loading && !d.error && d.items.length === 0 && !d.query.trim() && (
            <tr><td colSpan={6} className="dim" style={{ padding: 22, textAlign: "center" }}>
              No {label.toLowerCase()}s yet. Use <b>New {label}</b> to create one from the template.
            </td></tr>
          )}
          {!d.loading && !d.error && d.items.map((doc) => (
            <tr key={doc.id}>
              <td className="mono"><b>{doc.docNumber}</b></td>
              <td>{doc.partyName}</td>
              <td className="mono dim">{new Date(doc.createdAt).toLocaleDateString()}</td>
              <td className="num">{formatMoney(doc.currency, documentTotal(doc))}</td>
              <td><span className={`tag ${STATUS_TAG_CLASS[doc.status]}`}>{STATUS_LABEL[doc.status]}</span></td>
              <td style={{ textAlign: "right" }}>
                <span className="act" onClick={() => setReopenId(doc.id)}>Open</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {d.total > d.pageSize && (
        <div style={{ padding: "10px 18px", borderTop: "1px solid #e7ecf3", display: "flex", alignItems: "center", gap: 8 }}>
          <span className="dim" style={{ fontSize: 12 }}>
            {(d.page - 1) * d.pageSize + 1} – {Math.min(d.total, d.page * d.pageSize)} of {d.total}
          </span>
          <span className={`btn sm gh${d.page <= 1 ? " off" : ""}`} onClick={() => d.page > 1 && d.setPage(d.page - 1)}>‹</span>
          <span className={`btn sm gh${d.page >= d.pages ? " off" : ""}`} onClick={() => d.page < d.pages && d.setPage(d.page + 1)}>›</span>
        </div>
      )}

      {composerOpen && (
        <DocumentComposerModal
          type={type}
          onClose={() => setComposerOpen(false)}
          onSaved={() => d.refresh()}
        />
      )}

      {reopenId && (
        <ExistingDocumentModal id={reopenId} onClose={() => setReopenId(null)} onSaved={() => d.refresh()} />
      )}
    </div>
  );
}

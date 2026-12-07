"use client";

import type { DocumentLineItem } from "@/lib/api";
import { CURRENCIES, formatMoney } from "./document-constants";
import DocumentLineItemsEditor from "./DocumentLineItemsEditor";

/** The "fill in the template" step of DocumentComposerModal. */
export default function DocumentForm(props: {
  partyRoleLabel: string;
  partyName: string; setPartyName: (v: string) => void;
  partyAddress: string; setPartyAddress: (v: string) => void;
  partyEmail: string; setPartyEmail: (v: string) => void;
  partyGstin: string; setPartyGstin: (v: string) => void;
  partyState: string; setPartyState: (v: string) => void;
  placeOfSupply: string; setPlaceOfSupply: (v: string) => void;
  dueDate: string; setDueDate: (v: string) => void;
  terms: string; setTerms: (v: string) => void;
  currency: string; setCurrency: (v: string) => void;
  shipping: string; setShipping: (v: string) => void;
  advancePaid: string; setAdvancePaid: (v: string) => void;
  notes: string; setNotes: (v: string) => void;
  paymentTerms: string; setPaymentTerms: (v: string) => void;
  deliveryTerms: string; setDeliveryTerms: (v: string) => void;
  priceBasis: string; setPriceBasis: (v: string) => void;
  samplesTerms: string; setSamplesTerms: (v: string) => void;
  documentsOnOrder: string; setDocumentsOnOrder: (v: string) => void;
  termsAndConditions: string; setTermsAndConditions: (v: string) => void;
  bankName: string; setBankName: (v: string) => void;
  bankAccount: string; setBankAccount: (v: string) => void;
  bankIfsc: string; setBankIfsc: (v: string) => void;
  lineItems: DocumentLineItem[];
  updateItem: (i: number, patch: Partial<DocumentLineItem>) => void;
  addItem: () => void;
  removeItem: (i: number) => void;
  previewSubTotal: number;
  previewTotal: number;
  saving: boolean;
  error: string;
  onCreate: () => void;
  onCancel: () => void;
}) {
  const p = props;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="frm">
        <label className="fld w1">
          <span className="lbl">{p.partyRoleLabel} name</span>
          <input value={p.partyName} onChange={(e) => p.setPartyName(e.target.value)} placeholder="St. James's Hospital" autoFocus />
        </label>
        <label className="fld w1">
          <span className="lbl">{p.partyRoleLabel} email</span>
          <input value={p.partyEmail} onChange={(e) => p.setPartyEmail(e.target.value)} placeholder="finance@customer.com" />
        </label>
        <label className="fld w2">
          <span className="lbl">Address</span>
          <input value={p.partyAddress} onChange={(e) => p.setPartyAddress(e.target.value)} placeholder="Dublin, Ireland" />
        </label>
        <label className="fld">
          <span className="lbl">GSTIN</span>
          <input value={p.partyGstin} onChange={(e) => p.setPartyGstin(e.target.value)} placeholder="27ABECA6311Q1ZD" />
        </label>
        <label className="fld">
          <span className="lbl">State</span>
          <input value={p.partyState} onChange={(e) => p.setPartyState(e.target.value)} placeholder="27-Maharashtra" />
        </label>
        <label className="fld">
          <span className="lbl">Place of supply</span>
          <input value={p.placeOfSupply} onChange={(e) => p.setPlaceOfSupply(e.target.value)} placeholder="Export" />
        </label>
        <label className="fld">
          <span className="lbl">Due date</span>
          <input value={p.dueDate} onChange={(e) => p.setDueDate(e.target.value)} placeholder="13 Sep 2026" />
        </label>
        <label className="fld">
          <span className="lbl">Payment terms</span>
          <input value={p.terms} onChange={(e) => p.setTerms(e.target.value)} placeholder="Advance" />
        </label>
        <label className="fld">
          <span className="lbl">Currency</span>
          <select value={p.currency} onChange={(e) => p.setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>

      <DocumentLineItemsEditor lineItems={p.lineItems} currency={p.currency} updateItem={p.updateItem} addItem={p.addItem} removeItem={p.removeItem} />

      <div className="frm">
        <label className="fld w2">
          <span className="lbl">Payment terms</span>
          <input value={p.paymentTerms} onChange={(e) => p.setPaymentTerms(e.target.value)} placeholder="30 days from invoice date" />
        </label>
        <label className="fld w2">
          <span className="lbl">Delivery</span>
          <input value={p.deliveryTerms} onChange={(e) => p.setDeliveryTerms(e.target.value)} placeholder="2-3 weeks from PO · ex-warehouse Mumbai" />
        </label>
        <label className="fld w2">
          <span className="lbl">Price basis</span>
          <input value={p.priceBasis} onChange={(e) => p.setPriceBasis(e.target.value)} placeholder="By road, insured · freight as quoted" />
        </label>
        <label className="fld w2">
          <span className="lbl">Samples</span>
          <input value={p.samplesTerms} onChange={(e) => p.setSamplesTerms(e.target.value)} placeholder="50 g on request · charge adjustable in first order" />
        </label>
        <label className="fld w2">
          <span className="lbl">Documents</span>
          <input value={p.documentsOnOrder} onChange={(e) => p.setDocumentsOnOrder(e.target.value)} placeholder="CoA · MSDS · TSE/BSE · Specification sheet · GMP certificate" />
        </label>
      </div>

      <div className="frm">
        <label className="fld w2">
          <span className="lbl">Bank name</span>
          <input value={p.bankName} onChange={(e) => p.setBankName(e.target.value)} placeholder="HDFC Bank, Ulwe branch" />
        </label>
        <label className="fld">
          <span className="lbl">A/c number</span>
          <input value={p.bankAccount} onChange={(e) => p.setBankAccount(e.target.value)} placeholder="Account number" />
        </label>
        <label className="fld">
          <span className="lbl">IFSC</span>
          <input value={p.bankIfsc} onChange={(e) => p.setBankIfsc(e.target.value)} placeholder="IFSC code" />
        </label>
        <label className="fld w2">
          <span className="lbl">Terms and conditions (one per line)</span>
          <textarea rows={5} value={p.termsAndConditions} onChange={(e) => p.setTermsAndConditions(e.target.value)} />
        </label>
      </div>

      <div className="frm">
        <label className="fld">
          <span className="lbl">Shipping</span>
          <input value={p.shipping} onChange={(e) => p.setShipping(e.target.value)} placeholder="0" />
        </label>
        <label className="fld">
          <span className="lbl">Advance paid</span>
          <input value={p.advancePaid} onChange={(e) => p.setAdvancePaid(e.target.value)} placeholder="0" />
        </label>
        <label className="fld w2">
          <span className="lbl">Notes (optional)</span>
          <input value={p.notes} onChange={(e) => p.setNotes(e.target.value)} placeholder="Cold chain 2–8°C required." />
        </label>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 18, fontSize: 13, borderTop: "1px solid #eff2f6", paddingTop: 12 }}>
        <span className="dim">Sub total <b style={{ color: "#0f1b2a" }}>{formatMoney(p.currency, p.previewSubTotal)}</b></span>
        <span className="dim">Total <b style={{ color: "#0f1b2a" }}>{formatMoney(p.currency, p.previewTotal)}</b></span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="btn sm pri" style={{ opacity: p.saving ? 0.6 : 1 }} onClick={p.saving ? undefined : p.onCreate}>
          {p.saving ? "Creating…" : "Create & preview"}
        </span>
        <span className="btn sm" onClick={p.onCancel}>Cancel</span>
        {p.error && <span style={{ fontSize: 12, color: "#9c2c2c" }}>{p.error}</span>}
      </div>
    </div>
  );
}

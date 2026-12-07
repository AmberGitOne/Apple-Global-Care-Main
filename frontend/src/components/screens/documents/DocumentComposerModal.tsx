"use client";

import { useEffect, useState } from "react";
import {
  documentsApi,
  ApiError,
  type CommercialDocType,
  type CommercialDocument,
  type DocumentLineItem,
} from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { DOC_TYPE_LABEL, lineItemTotal, documentTotal } from "./document-constants";
import DocumentForm from "./DocumentForm";
import DocumentPreviewAndSend from "./DocumentPreviewAndSend";

type Step = "form" | "preview";

// Prefilled from the reference quotation; editable per document. One term per line.
const DEFAULT_TERMS_AND_CONDITIONS = [
  "Prices are exclusive of GST, charged at the rate shown per line as applicable on the date of invoice.",
  "Supply only against a valid drug licence under the Drugs and Cosmetics Rules, 1945.",
  "Quantities are subject to availability at the time of order.",
  "Interest at 18% a year on payments received after the due date.",
  "Subject to Mumbai jurisdiction.",
].join("\n");

const EMPTY_ITEM: DocumentLineItem = {
  name: "",
  hsnSac: "",
  quantity: 1,
  unit: "",
  pricePerUnit: 0,
  pack: "",
  leadTime: "",
  gstRate: 0,
};

/**
 * One modal that both creates a Proforma Invoice or Purchase Order from a
 * template (matching the field layout of the company's existing PI/PO PDFs
 * — see backend/src/documents/pdf/commercial-document.pdf.ts) and, once
 * saved, previews the rendered PDF and sends it to the customer/supplier in
 * one click (POST /documents/:id/send). Used from both the Finance screen
 * (Proforma Invoices) and the Purchasing screen (Purchase Orders) — the two
 * only differ in `type` and copy. Reuses the legacy app's #docwrap overlay
 * look (see crm.css) rather than introducing a new modal pattern.
 */
export default function DocumentComposerModal({
  type,
  onClose,
  onSaved,
}: {
  type: CommercialDocType;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>("form");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [doc, setDoc] = useState<CommercialDocument | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const isInvoice = type !== "PURCHASE_ORDER";
  const partyRoleLabel = isInvoice ? "Customer" : "Supplier";

  const [partyName, setPartyName] = useState("");
  const [partyAddress, setPartyAddress] = useState("");
  const [partyEmail, setPartyEmail] = useState("");
  const [partyGstin, setPartyGstin] = useState("");
  const [partyState, setPartyState] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [terms, setTerms] = useState("Advance");
  const [currency, setCurrency] = useState("$");
  const [shipping, setShipping] = useState("0");
  const [advancePaid, setAdvancePaid] = useState("0");
  const [notes, setNotes] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [deliveryTerms, setDeliveryTerms] = useState("");
  const [priceBasis, setPriceBasis] = useState("");
  const [samplesTerms, setSamplesTerms] = useState("");
  const [documentsOnOrder, setDocumentsOnOrder] = useState("");
  const [termsAndConditions, setTermsAndConditions] = useState(DEFAULT_TERMS_AND_CONDITIONS);
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [lineItems, setLineItems] = useState<DocumentLineItem[]>([{ ...EMPTY_ITEM }]);

  const [sendTo, setSendTo] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  function updateItem(index: number, patch: Partial<DocumentLineItem>) {
    setLineItems((items) => items.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setLineItems((items) => [...items, { ...EMPTY_ITEM }]);
  }
  function removeItem(index: number) {
    setLineItems((items) => (items.length > 1 ? items.filter((_, i) => i !== index) : items));
  }

  const previewSubTotal = lineItems.reduce((sum, li) => sum + lineItemTotal(li.quantity, li.pricePerUnit), 0);
  const previewTotal = documentTotal({
    lineItems,
    shipping: parseFloat(shipping) || 0,
    advancePaid: parseFloat(advancePaid) || 0,
  });

  async function handleCreateAndPreview() {
    if (!partyName.trim()) {
      setError(`Give the ${partyRoleLabel.toLowerCase()} a name.`);
      return;
    }
    if (lineItems.some((li) => !li.name.trim() || li.quantity <= 0 || li.pricePerUnit < 0)) {
      setError("Every line item needs a name, a quantity above zero and a price.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const created = await documentsApi.create({
        type,
        partyName: partyName.trim(),
        partyAddress: partyAddress || undefined,
        partyEmail: partyEmail || undefined,
        partyGstin: partyGstin || undefined,
        partyState: partyState || undefined,
        placeOfSupply: placeOfSupply || undefined,
        dueDate: dueDate || undefined,
        terms: terms || undefined,
        currency,
        shipping: parseFloat(shipping) || 0,
        advancePaid: parseFloat(advancePaid) || 0,
        notes: notes || undefined,
        paymentTerms: paymentTerms || undefined,
        deliveryTerms: deliveryTerms || undefined,
        priceBasis: priceBasis || undefined,
        samplesTerms: samplesTerms || undefined,
        documentsOnOrder: documentsOnOrder || undefined,
        termsAndConditions: termsAndConditions || undefined,
        bankName: bankName || undefined,
        bankAccount: bankAccount || undefined,
        bankIfsc: bankIfsc || undefined,
        lineItems: lineItems.map((li) => ({
          name: li.name.trim(),
          hsnSac: li.hsnSac || undefined,
          quantity: Number(li.quantity),
          unit: li.unit || undefined,
          pricePerUnit: Number(li.pricePerUnit),
          pack: li.pack || undefined,
          leadTime: li.leadTime || undefined,
          gstRate: Number(li.gstRate) || 0,
        })),
      });
      setDoc(created);
      if (partyEmail) setSendTo(partyEmail);
      setStep("preview");
      // Refresh the list behind the modal immediately — a document is a real
      // saved record as soon as it's created (status DRAFT), not only once
      // it's emailed, so the list shouldn't wait for handleSend to call this.
      onSaved();
      setPdfLoading(true);
      const blob = await documentsApi.fetchPdfBlob(created.id);
      setPdfUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create the document.");
    } finally {
      setSaving(false);
      setPdfLoading(false);
    }
  }

  async function handleSend() {
    if (!doc) return;
    if (!sendTo.trim()) {
      setSendError(`Enter the ${partyRoleLabel.toLowerCase()}'s email address.`);
      return;
    }
    setSending(true);
    setSendError("");
    try {
      await documentsApi.send(doc.id, { to: sendTo.trim() });
      setSent(true);
      onSaved();
    } catch (e) {
      setSendError(e instanceof ApiError ? e.message : "Could not send the email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      // See frontend/src/lib/legacy/stop-generic-action.ts: stops every click
      // inside this modal (Close, Download PDF, form fields, Create &
      // preview, Send, line-item Add/Remove, …) from falling into the legacy
      // runtime's generic "add a row from this table's headers" catch-all —
      // which is exactly the unrelated "New Purchase Order" dialog with
      // Order/Supplier/Created/Total/Status fields that used to appear on
      // top of this real form and silently write a fake row into the page's
      // DOM, bypassing React and this component entirely.
      onClick={stopGenericAction}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 400,
        background: "rgba(12,20,38,.55)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        overflow: "auto",
        padding: "22px 16px 40px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 860, display: "flex", alignItems: "center", gap: 10, marginBottom: 12, color: "#fff" }}>
        <span style={{ fontSize: 13.5, fontWeight: 600, marginRight: "auto", color: "#fff" }}>
          {step === "form" ? `New ${DOC_TYPE_LABEL[type]}` : `${doc?.docNumber} · ${DOC_TYPE_LABEL[type]}`}
        </span>
        {step === "preview" && pdfUrl && (
          <a className="btn sm" href={pdfUrl} download={`${doc?.docNumber}.pdf`} style={{ background: "#fff", borderColor: "#fff" }}>
            Download PDF
          </a>
        )}
        <span className="btn sm" style={{ background: "#fff", borderColor: "#fff" }} onClick={onClose}>Close</span>
      </div>

      <div style={{ width: "100%", maxWidth: 860, background: "#fff", borderRadius: 14, padding: "28px 32px 32px", boxShadow: "0 18px 50px rgba(8,15,35,.35)" }}>
        {step === "form" && (
          <DocumentForm
            partyRoleLabel={partyRoleLabel}
            partyName={partyName} setPartyName={setPartyName}
            partyAddress={partyAddress} setPartyAddress={setPartyAddress}
            partyEmail={partyEmail} setPartyEmail={setPartyEmail}
            partyGstin={partyGstin} setPartyGstin={setPartyGstin}
            partyState={partyState} setPartyState={setPartyState}
            placeOfSupply={placeOfSupply} setPlaceOfSupply={setPlaceOfSupply}
            dueDate={dueDate} setDueDate={setDueDate}
            terms={terms} setTerms={setTerms}
            currency={currency} setCurrency={setCurrency}
            shipping={shipping} setShipping={setShipping}
            advancePaid={advancePaid} setAdvancePaid={setAdvancePaid}
            notes={notes} setNotes={setNotes}
            paymentTerms={paymentTerms} setPaymentTerms={setPaymentTerms}
            deliveryTerms={deliveryTerms} setDeliveryTerms={setDeliveryTerms}
            priceBasis={priceBasis} setPriceBasis={setPriceBasis}
            samplesTerms={samplesTerms} setSamplesTerms={setSamplesTerms}
            documentsOnOrder={documentsOnOrder} setDocumentsOnOrder={setDocumentsOnOrder}
            termsAndConditions={termsAndConditions} setTermsAndConditions={setTermsAndConditions}
            bankName={bankName} setBankName={setBankName}
            bankAccount={bankAccount} setBankAccount={setBankAccount}
            bankIfsc={bankIfsc} setBankIfsc={setBankIfsc}
            lineItems={lineItems} updateItem={updateItem} addItem={addItem} removeItem={removeItem}
            previewSubTotal={previewSubTotal} previewTotal={previewTotal}
            saving={saving} error={error} onCreate={handleCreateAndPreview} onCancel={onClose}
          />
        )}

        {step === "preview" && doc && (
          <DocumentPreviewAndSend
            doc={doc}
            pdfUrl={pdfUrl}
            pdfLoading={pdfLoading}
            sendTo={sendTo} setSendTo={setSendTo}
            sending={sending} sendError={sendError} sent={sent}
            onSend={handleSend}
            partyRoleLabel={partyRoleLabel}
          />
        )}
      </div>
    </div>
  );
}

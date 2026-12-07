"use client";

import { useEffect, useState } from "react";
import { documentsApi, ApiError, type CommercialDocument } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { DOC_TYPE_LABEL } from "./document-constants";
import DocumentPreviewAndSend from "./DocumentPreviewAndSend";

/**
 * Reopens a previously-created PI/PO: loads it, renders its PDF and allows
 * sending (or re-sending) it by email — the "Open" action on a
 * DocumentsListCard row. Shares the preview/send UI with
 * DocumentComposerModal's second step so a freshly-created and a reopened
 * document look and behave identically.
 */
export default function ExistingDocumentModal({
  id,
  onClose,
  onSaved,
}: {
  id: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [doc, setDoc] = useState<CommercialDocument | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [sendTo, setSendTo] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    Promise.all([documentsApi.get(id), documentsApi.fetchPdfBlob(id)])
      .then(([fetchedDoc, blob]) => {
        if (cancelled) return;
        setDoc(fetchedDoc);
        setSendTo(fetchedDoc.sentTo || fetchedDoc.partyEmail || "");
        setSent(fetchedDoc.status === "SENT");
        setPdfUrl(URL.createObjectURL(blob));
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Could not load the document.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  async function handleSend() {
    if (!doc) return;
    if (!sendTo.trim()) {
      setSendError("Enter an email address.");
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

  const partyRoleLabel = doc?.type === "PURCHASE_ORDER" ? "Supplier" : "Customer";

  return (
    <div
      // See frontend/src/lib/legacy/stop-generic-action.ts and the matching
      // comment in DocumentComposerModal.tsx.
      onClick={stopGenericAction}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(12,20,38,.55)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        overflow: "auto",
        padding: "22px 16px 40px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 860, display: "flex", alignItems: "center", gap: 10, marginBottom: 12, color: "#fff" }}>
        <span style={{ fontSize: 13.5, fontWeight: 600, marginRight: "auto" }}>
          {doc ? `${doc.docNumber} · ${DOC_TYPE_LABEL[doc.type]}` : "Loading…"}
        </span>
        {pdfUrl && doc && (
          <a className="btn sm" href={pdfUrl} download={`${doc.docNumber}.pdf`} style={{ background: "#fff", borderColor: "#fff" }}>
            Download PDF
          </a>
        )}
        <span className="btn sm" style={{ background: "#fff", borderColor: "#fff" }} onClick={onClose}>Close</span>
      </div>

      <div style={{ width: "100%", maxWidth: 860, background: "#fff", borderRadius: 14, padding: "28px 32px 32px", boxShadow: "0 18px 50px rgba(8,15,35,.35)" }}>
        {loading && <div style={{ color: "#8b98ab", fontSize: 13 }}>Loading…</div>}
        {!loading && loadError && <div style={{ color: "#9c2c2c", fontSize: 13 }}>{loadError}</div>}
        {!loading && !loadError && doc && (
          <DocumentPreviewAndSend
            doc={doc}
            pdfUrl={pdfUrl}
            pdfLoading={false}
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

"use client";

import type { CommercialDocument } from "@/lib/api";

/** The "preview the PDF and send it" step of DocumentComposerModal. */
export default function DocumentPreviewAndSend({
  doc,
  pdfUrl,
  pdfLoading,
  sendTo,
  setSendTo,
  sending,
  sendError,
  sent,
  onSend,
  partyRoleLabel,
}: {
  doc: CommercialDocument;
  pdfUrl: string | null;
  pdfLoading: boolean;
  sendTo: string;
  setSendTo: (v: string) => void;
  sending: boolean;
  sendError: string;
  sent: boolean;
  onSend: () => void;
  partyRoleLabel: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ border: "1px solid #e7ecf3", borderRadius: 10, overflow: "hidden", height: 480, background: "#f4f6f9" }}>
        {pdfLoading && <div style={{ padding: 20, color: "#8b98ab", fontSize: 13 }}>Rendering preview…</div>}
        {!pdfLoading && pdfUrl && (
          <iframe src={pdfUrl} title={`${doc.docNumber} preview`} style={{ width: "100%", height: "100%", border: "none" }} />
        )}
      </div>

      <div className="frm" style={{ alignItems: "center" }}>
        <label className="fld w1">
          <span className="lbl">Send to ({partyRoleLabel.toLowerCase()} email)</span>
          <input value={sendTo} onChange={(e) => setSendTo(e.target.value)} placeholder="finance@customer.com" disabled={sent} />
        </label>
        {!sent ? (
          <span className="btn sm pri" style={{ opacity: sending ? 0.6 : 1 }} onClick={sending ? undefined : onSend}>
            {sending ? "Sending…" : `Send ${doc.docNumber} by email`}
          </span>
        ) : (
          <span className="tag t-green">Sent to {sendTo}</span>
        )}
        {sendError && <span style={{ fontSize: 12, color: "#9c2c2c" }}>{sendError}</span>}
      </div>
    </div>
  );
}

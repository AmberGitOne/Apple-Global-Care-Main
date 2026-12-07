"use client";

import { useState, type FormEvent } from "react";
import { ticketsApi, ApiError, type TicketChannel, type Department } from "@/lib/api";
import { CHANNEL_LABEL, DESK_LABEL } from "./ticket-constants";

const CHANNELS = Object.keys(CHANNEL_LABEL) as TicketChannel[];
const DESKS = Object.keys(DESK_LABEL) as Department[];

/**
 * New-ticket composer — mirrors the legacy compose window's role (cpOpen(null))
 * but as a real form posting to POST /tickets. Kept intentionally simple (a
 * plain centred sheet using the CRM's existing .gf-sheet/.gform classes from
 * crm.css) rather than porting the full Gmail-style rich-text composer, since
 * the backend models a ticket's opening message as plain text.
 */
export default function TicketComposeModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [fromName, setFromName] = useState("");
  const [subject, setSubject] = useState("");
  const [channel, setChannel] = useState<TicketChannel>("EMAIL");
  const [desk, setDesk] = useState<Department | "">("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fromName.trim() || !subject.trim()) {
      setError("Give the ticket a sender and a subject.");
      return;
    }
    setSubmitting(true);
    try {
      await ticketsApi.create({
        fromName: fromName.trim(),
        subject: subject.trim(),
        channel,
        desk: desk || undefined,
        body: body.trim() || undefined,
      });
      onCreated();
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create the ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="gform" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gf-sheet">
        <div className="gf-hd">
          <h2>New ticket</h2>
          <span className="gf-x" onClick={onClose}>&times;</span>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="gf-body">
            <div className="frm">
              <label className="fld w1">
                <span className="lbl">From</span>
                <input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Patient or company name" autoFocus />
              </label>
              <label className="fld">
                <span className="lbl">Channel</span>
                <select value={channel} onChange={(e) => setChannel(e.target.value as TicketChannel)}>
                  {CHANNELS.map((c) => (
                    <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>
                  ))}
                </select>
              </label>
              <label className="fld">
                <span className="lbl">Route to desk</span>
                <select value={desk} onChange={(e) => setDesk(e.target.value as Department | "")}>
                  <option value="">Auto (routing rules)</option>
                  {DESKS.map((d) => (
                    <option key={d} value={d}>{DESK_LABEL[d]}</option>
                  ))}
                </select>
              </label>
              <label className="fld w2">
                <span className="lbl">Subject</span>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What is this about?" />
              </label>
              <label className="fld w2">
                <span className="lbl">Message</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Opening message (optional)" />
              </label>
            </div>
            {error && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#9c2c2c", background: "#fbe9e9", borderRadius: 7, padding: "8px 10px" }}>
                {error}
              </div>
            )}
          </div>
          <div className="gf-ft">
            <span className="btn sm" onClick={onClose}>Cancel</span>
            <button type="submit" className="btn sm pri" disabled={submitting} style={{ marginLeft: "auto" }}>
              {submitting ? "Creating…" : "Create ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

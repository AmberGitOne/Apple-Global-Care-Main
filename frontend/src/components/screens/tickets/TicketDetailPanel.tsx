"use client";

import { useEffect, useState } from "react";
import { ticketsApi, ApiError, type Ticket } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { CHANNEL_TAG_CLASS, PRIORITY_TAG_CLASS, PRIORITY_LABEL, CHANNEL_LABEL, DESK_LABEL, formatRelativeTime } from "./ticket-constants";

/**
 * Inline thread view + reply/note composer for a single ticket, opened by
 * clicking a row in the mailbox. Mirrors the legacy runtime's renderDetail()
 * + the #td-reply/#td-send composer, but reads/writes the real backend
 * (GET /tickets/:id, POST /tickets/:id/messages) instead of S.tickets.
 */
export default function TicketDetailPanel({
  ticketId,
  onClose,
  onChanged,
}: {
  ticketId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [body, setBody] = useState("");
  const [after, setAfter] = useState<"" | "waiting" | "closed">("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Opening a ticket marks it read on the backend, mirroring the legacy
    // openTicket()'s `t.unread = false`.
    ticketsApi
      .open(ticketId)
      .then((t) => {
        if (!cancelled) setTicket(t);
      })
      .catch(() => {
        ticketsApi.get(ticketId).then((t) => {
          if (!cancelled) setTicket(t);
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  async function handleSend() {
    if (!body.trim()) {
      setError(mode === "note" ? "Write the note first" : "Type a reply first");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const { ticket: updated } = await ticketsApi.addMessage(ticketId, {
        body: body.trim(),
        isNote: mode === "note",
        after: after || undefined,
      });
      setTicket(updated);
      setBody("");
      setAfter("");
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send.");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="pad" style={{ color: "#8b98ab" }}>Loading ticket…</div>
      </div>
    );
  }
  if (!ticket) {
    return (
      <div className="card">
        <div className="pad" style={{ color: "#8b98ab" }}>Ticket not found.</div>
      </div>
    );
  }

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts.
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="card" style={{ padding: "13px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{ticket.code}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{ticket.subject}</span>
        <span className={`tag ${CHANNEL_TAG_CLASS[ticket.channel]}`}>{CHANNEL_LABEL[ticket.channel]}</span>
        <span className={`tag ${PRIORITY_TAG_CLASS[ticket.priority]}`}>{PRIORITY_LABEL[ticket.priority]}</span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 7 }}>
          <span className="btn sm" onClick={onClose}>Back to list</span>
        </span>
      </div>

      <div className="card">
        <div className="pad" style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "#8b98ab" }}>
            <span className="pip" style={{ background: "#8b98ab" }} />
            Opened on {CHANNEL_LABEL[ticket.channel]} · routed to {ticket.desk ? DESK_LABEL[ticket.desk] : "Triage"}
            {ticket.escalatedTo ? ` · escalated to ${ticket.escalatedTo}` : ""}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {ticket.messages.length === 0 && (
              <div style={{ color: "#8b98ab", fontSize: 12.5 }}>No messages yet.</div>
            )}
            {ticket.messages.map((m) => {
              const out = m.side === "OUT";
              const isNote = m.isNote;
              const who = m.side === "NOTE" || m.side === "OUT" ? "You" : ticket.fromName;
              const initials = who.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
              return (
                <div key={m.id} style={{ display: "flex", gap: 10 }}>
                  <span className="avat" style={out ? { background: "#e8eefc", color: "#1d4ed8" } : undefined}>
                    {initials}
                  </span>
                  <div
                    className={isNote ? "thr-note" : ""}
                    style={{ flex: 1, background: out ? "#e8eefc" : "#f4f6f9", borderRadius: 10, padding: "11px 13px" }}
                  >
                    <div style={{ display: "flex", gap: 7, alignItems: "center", fontSize: 11.5 }}>
                      <b style={{ fontSize: 12.5 }}>{who}</b>
                      {isNote && <span className="tag t-amber" style={{ fontSize: 10 }}>Internal note</span>}
                      {m.channel && <span className="tag t-grey" style={{ fontSize: 10 }}>{CHANNEL_LABEL[m.channel]}</span>}
                      <span className="dim mono" style={{ marginLeft: "auto" }}>{formatRelativeTime(m.sentAt)}</span>
                    </div>
                    <div style={{ marginTop: 5, fontSize: 12.5, whiteSpace: "pre-wrap" }}>{m.body}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="comp">
            <div className="comp-tabs">
              <div className={`ctab${mode === "reply" ? " on" : ""}`} onClick={() => setMode("reply")}>Reply</div>
              <div className={`ctab${mode === "note" ? " on" : ""}`} onClick={() => setMode("note")}>Internal note</div>
            </div>
            <div className="comp-body">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={mode === "note" ? "Write a note only your desk can see…" : "Write a reply…"}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              {error && (
                <div style={{ marginTop: 8, fontSize: 12, color: "#9c2c2c" }}>{error}</div>
              )}
              <div className="comp-foot">
                {mode === "reply" && (
                  <select className="dd" value={after} onChange={(e) => setAfter(e.target.value as "" | "waiting" | "closed")}>
                    <option value="">Keep open</option>
                    <option value="waiting">Mark waiting on customer</option>
                    <option value="closed">Close ticket after sending</option>
                  </select>
                )}
                <span
                  className="btn sm pri"
                  style={{ marginLeft: "auto", opacity: sending ? 0.6 : 1, pointerEvents: sending ? "none" : "auto" }}
                  onClick={handleSend}
                >
                  {sending ? "Sending…" : mode === "note" ? "Save note" : "Send reply"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

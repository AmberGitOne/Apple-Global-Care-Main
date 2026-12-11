"use client";

import { useEffect, useRef, useState } from "react";
import { ticketsApi, ApiError, fetchAttachmentBlobUrl, type Ticket, type Label, type TicketStatus } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { CHANNEL_TAG_CLASS, PRIORITY_TAG_CLASS, PRIORITY_LABEL, CHANNEL_LABEL, DESK_LABEL, shade, formatRelativeTime } from "./ticket-constants";

// Mirrors backend/src/tickets/tickets.controller.ts's ATTACHMENT_LIMITS and
// TicketComposeModal.tsx's same constants exactly.
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Deal pipeline (Open -> Answered -> Quotation Sent -> Follow-up -> Deal
// Closed) — a sales-progress tracker independent of the Gmail-style
// folder/unread state, mirroring backend/prisma/schema.prisma's TicketStatus.
const STATUS_STEPS: { key: TicketStatus; label: string }[] = [
  { key: "OPEN", label: "Open" },
  { key: "ANSWERED", label: "Answered" },
  { key: "QUOTATION_SENT", label: "Quotation Sent" },
  { key: "FOLLOW_UP", label: "Follow-up" },
  { key: "DEAL_CLOSED", label: "Deal Closed" },
];
const STATUS_COLOUR: Record<TicketStatus, string> = {
  OPEN: "#1d4ed8",
  ANSWERED: "#15803d",
  QUOTATION_SENT: "#7c3aed",
  FOLLOW_UP: "#d97706",
  DEAL_CLOSED: "#059669",
};

/**
 * Inline thread view + reply/note composer for a single ticket, opened by
 * clicking a row in the mailbox. Mirrors the legacy runtime's renderDetail()
 * + the #td-reply/#td-send composer, but reads/writes the real backend
 * (GET /tickets/:id, POST /tickets/:id/messages) instead of S.tickets.
 */
export default function TicketDetailPanel({
  ticketId,
  initialTicket,
  allLabels,
  onClose,
  onChanged,
}: {
  ticketId: string;
  /** The row from the mailbox list, already in memory — rendered
   *  immediately so opening a ticket feels instant, while the full detail
   *  (which may include messages the lighter list payload omitted) loads
   *  in behind it. */
  initialTicket?: Ticket;
  allLabels: Label[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [ticket, setTicket] = useState<Ticket | null>(initialTicket ?? null);
  // Only shows the full-screen "Loading ticket…" state when there is truly
  // nothing to render yet (e.g. a bookmarked/deep-linked ticket) — not on
  // every open, which is what made opening any ticket feel slow before.
  const [loading, setLoading] = useState(!initialTicket);
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [body, setBody] = useState("");
  const [after, setAfter] = useState<"" | "waiting" | "closed">("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const replyFileInputRef = useRef<HTMLInputElement | null>(null);
  const [labelMenuOpen, setLabelMenuOpen] = useState(false);
  const [labelBusy, setLabelBusy] = useState(false);
  const labelBtnRef = useRef<HTMLSpanElement | null>(null);
  const labelMenuRef = useRef<HTMLDivElement | null>(null);
  const [labelMenuPos, setLabelMenuPos] = useState<{ top: number; right: number } | null>(null);

  // Closes the Labels dropdown on any click elsewhere — needed since it's
  // now a position:fixed overlay rendered outside the header card's own
  // layout flow (see the dropdown's render comment below for why), so it no
  // longer benefits from being a DOM descendant the user visually expects to
  // click away from in the normal way.
  useEffect(() => {
    if (!labelMenuOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (labelBtnRef.current?.contains(target)) return;
      if (labelMenuRef.current?.contains(target)) return;
      setLabelMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [labelMenuOpen]);

  useEffect(() => {
    let cancelled = false;
    // Opening a ticket marks it read on the backend, mirroring the legacy
    // openTicket()'s `t.unread = false`. Runs regardless of whether
    // initialTicket was supplied, since that's a list-view snapshot that may
    // be stale/unread and doesn't carry the full message thread.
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

  async function toggleLabel(labelId: string, has: boolean) {
    setLabelBusy(true);
    try {
      const updated = has
        ? await ticketsApi.removeLabel(ticketId, labelId)
        : await ticketsApi.addLabel(ticketId, labelId);
      setTicket(updated);
      onChanged();
    } finally {
      setLabelBusy(false);
    }
  }

  async function handleTrash() {
    await ticketsApi.remove(ticketId);
    onChanged();
    onClose();
  }

  async function handleRestore() {
    const updated = await ticketsApi.restore(ticketId);
    setTicket(updated);
    onChanged();
  }

  async function handlePurge() {
    if (!window.confirm("Permanently delete this ticket? This cannot be undone.")) return;
    await ticketsApi.purge(ticketId);
    onChanged();
    onClose();
  }

  async function handleStatusChange(status: TicketStatus) {
    if (!ticket || ticket.status === status) return;
    // Optimistic update: the pipeline step (and every backward step's
    // "completed" colouring, which is purely derived from comparing each
    // step's index against ticket.status) repaints the instant you click,
    // instead of waiting on the round trip to the backend. The PATCH below
    // still runs and is what actually persists the change — if it fails,
    // the click is rolled back to the last known-good status rather than
    // leaving the UI showing a stage that was never actually saved.
    const previousStatus = ticket.status;
    setTicket({ ...ticket, status });
    setError(null);
    try {
      const updated = await ticketsApi.updateTicketStatus(ticketId, status);
      setTicket(updated);
      onChanged();
    } catch (e) {
      setTicket((t) => (t ? { ...t, status: previousStatus } : t));
      setError(e instanceof ApiError ? e.message : "Could not update status.");
    }
  }

  function addReplyFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    setError(null);
    const tooBig = incoming.find((f) => f.size > MAX_FILE_SIZE);
    if (tooBig) {
      setError(`"${tooBig.name}" is over the 10 MB attachment limit.`);
      return;
    }
    setReplyFiles((prev) => {
      const combined = [...prev, ...incoming];
      if (combined.length > MAX_FILES) {
        setError(`You can attach up to ${MAX_FILES} files.`);
        return prev;
      }
      return combined;
    });
  }

  function removeReplyFile(index: number) {
    setReplyFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleViewAttachment(attachmentId: string, filename: string) {
    try {
      const url = await fetchAttachmentBlobUrl(ticketId, attachmentId);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Give the browser a moment to start the download/open before revoking.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not open the attachment.");
    }
  }

  async function handleSend() {
    if (!body.trim() && replyFiles.length === 0) {
      setError(mode === "note" ? "Write the note first" : "Type a reply first");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const { ticket: updated } = await ticketsApi.addMessage(
        ticketId,
        {
          body: body.trim(),
          isNote: mode === "note",
          after: after || undefined,
        },
        replyFiles,
      );
      setTicket(updated);
      setBody("");
      setAfter("");
      setReplyFiles([]);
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

  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === ticket.status);

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts.
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="card" style={{ padding: "13px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{ticket.code}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{ticket.subject}</span>
        <span className={`tag ${CHANNEL_TAG_CLASS[ticket.channel]}`}>{CHANNEL_LABEL[ticket.channel]}</span>
        <span className={`tag ${PRIORITY_TAG_CLASS[ticket.priority]}`}>{PRIORITY_LABEL[ticket.priority]}</span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 7, position: "relative" }}>
          <span
            ref={labelBtnRef}
            className="btn sm"
            onClick={() => {
              if (!labelMenuOpen && labelBtnRef.current) {
                const r = labelBtnRef.current.getBoundingClientRect();
                setLabelMenuPos({ top: r.bottom + 6, right: window.innerWidth - r.right });
              }
              setLabelMenuOpen((s) => !s);
            }}
          >
            Labels
          </span>
          {labelMenuOpen && labelMenuPos && (
            // position: fixed (not absolute) + viewport coordinates from the
            // button's own getBoundingClientRect(): the header toolbar lives
            // inside a `.card`, and crm.css sets `.content .card{overflow:
            // hidden}` for its rounded corners — an absolutely-positioned
            // dropdown nested inside that card was being silently clipped to
            // invisibility rather than failing to open, which is why
            // clicking "Labels" looked like it did nothing at all.
            <div
              ref={labelMenuRef}
              style={{
                position: "fixed",
                top: labelMenuPos.top,
                right: labelMenuPos.right,
                background: "#fff",
                border: "1px solid #e7ecf3",
                borderRadius: 10,
                boxShadow: "0 8px 24px rgba(15,27,42,.12)",
                padding: 8,
                zIndex: 400,
                minWidth: 180,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {allLabels.length === 0 && (
                <div style={{ fontSize: 12, color: "#8b98ab", padding: "6px 8px" }}>
                  No labels yet — create one from the mailbox toolbar.
                </div>
              )}
              {allLabels.map((l) => {
                const has = ticket.labels.some((tl) => tl.label.id === l.id);
                return (
                  <div
                    key={l.id}
                    onClick={() => !labelBusy && toggleLabel(l.id, has)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 12.5,
                      padding: "6px 8px",
                      borderRadius: 7,
                      cursor: labelBusy ? "default" : "pointer",
                      background: has ? shade(l.colour, 0.9) : "transparent",
                    }}
                  >
                    <i style={{ width: 8, height: 8, borderRadius: "50%", background: l.colour, display: "inline-block" }} />
                    <span style={{ flex: 1 }}>{l.name}</span>
                    {has && <span style={{ color: l.colour }}>✓</span>}
                  </div>
                );
              })}
            </div>
          )}
          {ticket.folder === "TRASH" ? (
            <>
              <span className="btn sm" onClick={handleRestore}>Restore</span>
              <span className="btn sm gh" style={{ color: "#9c2c2c" }} onClick={handlePurge}>Delete forever</span>
            </>
          ) : (
            <span className="btn sm gh" onClick={handleTrash}>Delete</span>
          )}
          <span className="btn sm" onClick={onClose}>Back to list</span>
        </span>
      </div>

      <div className="card" style={{ padding: "14px 18px" }}>
        <div style={{ fontSize: 12, color: "#8b98ab", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
          Deal pipeline
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {STATUS_STEPS.map((step, i) => {
            const isActive = i === currentStepIndex;
            const isCompleted = i < currentStepIndex;
            const isLast = i === STATUS_STEPS.length - 1;
            return (
              <div key={step.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: 1 }}>
                <div
                  onClick={() => handleStatusChange(step.key)}
                  style={{
                    cursor: "pointer",
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: 11,
                    background: isActive ? STATUS_COLOUR[step.key] : isCompleted ? "#e5e7eb" : "#f3f4f6",
                    color: isActive || isCompleted ? "#fff" : "#9ca3af",
                    border: isActive ? "2px solid #fff" : "none",
                    boxShadow: isActive ? "0 2px 4px rgba(0,0,0,0.15)" : "none",
                  }}
                >
                  {i + 1}
                </div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: isActive ? STATUS_COLOUR[step.key] : isCompleted ? "#6b7280" : "#9ca3af",
                    fontWeight: isActive ? 600 : 400,
                    textAlign: "center",
                  }}
                >
                  {step.label}
                </div>
                {!isLast && (
                  <div
                    style={{
                      width: "100%",
                      height: 2,
                      background: isCompleted ? STATUS_COLOUR[STATUS_STEPS[i + 1].key] : "#e5e7eb",
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="pad" style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "#8b98ab" }}>
            <span className="pip" style={{ background: "#8b98ab" }} />
            Opened on {CHANNEL_LABEL[ticket.channel]} · routed to {ticket.desk ? DESK_LABEL[ticket.desk] : "Triage"}
            {ticket.escalatedTo ? ` · escalated to ${ticket.escalatedTo}` : ""}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {!ticket.messages && (
              <div style={{ color: "#8b98ab", fontSize: 12.5 }}>Loading the message thread…</div>
            )}
            {ticket.messages?.length === 0 && (
              <div style={{ color: "#8b98ab", fontSize: 12.5 }}>No messages yet.</div>
            )}
            {ticket.messages?.map((m) => {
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
                    {m.attachments && m.attachments.length > 0 && (
                      <div className="cfiles">
                        {m.attachments.map((a) => (
                          <span
                            className="att"
                            key={a.id}
                            onClick={() => handleViewAttachment(a.id, a.filename)}
                            style={{ cursor: "pointer" }}
                          >
                            <span className="ft" style={{ background: "#6b7a90" }}>
                              {a.filename.split(".").pop()?.slice(0, 3).toUpperCase() || "FILE"}
                            </span>
                            <span>
                              <span className="fn">{a.filename}</span>
                              <span className="fs">{formatFileSize(a.size)}</span>
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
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
              {replyFiles.length > 0 && (
                <div className="cfiles">
                  {replyFiles.map((f, i) => (
                    <span className="att" key={`${f.name}-${i}`}>
                      <span className="ft" style={{ background: "#6b7a90" }}>
                        {f.name.split(".").pop()?.slice(0, 3).toUpperCase() || "FILE"}
                      </span>
                      <span>
                        <span className="fn">{f.name}</span>
                        <span className="fs">{formatFileSize(f.size)}</span>
                      </span>
                      <b onClick={() => removeReplyFile(i)} title="Remove">&times;</b>
                    </span>
                  ))}
                </div>
              )}
              {error && (
                <div style={{ marginTop: 8, fontSize: 12, color: "#9c2c2c" }}>{error}</div>
              )}
              <div className="comp-foot">
                <input
                  ref={replyFileInputRef}
                  type="file"
                  multiple
                  hidden
                  onChange={(e) => {
                    addReplyFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <span className="btn sm gh" onClick={() => replyFileInputRef.current?.click()}>
                  📎 Attach
                </span>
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

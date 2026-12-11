"use client";

import { useRef, useState, type FormEvent } from "react";
import { ticketsApi, ApiError } from "@/lib/api";

// 10 MB per file, 5 files — mirrors backend/src/tickets/tickets.controller.ts's
// ATTACHMENT_LIMITS exactly, so an over-limit file is rejected here with a
// clear message instead of failing with a raw 413 from the server.
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * New-email composer — a plain Gmail-style "To / Subject / Message" form
 * (mirrors the reference Email Inbox design: no desk routing, no channel
 * picker) plus a file-attach button. Posts to POST /tickets with channel
 * fixed to EMAIL — this is a real outbound email, and the backend's own
 * routing rules (tickets.service.ts's routeDesk()) already auto-assign a
 * desk from the subject when none is explicitly given, so no manual field
 * is needed.
 */
export default function TicketComposeModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    setError(null);
    const tooBig = incoming.find((f) => f.size > MAX_FILE_SIZE);
    if (tooBig) {
      setError(`"${tooBig.name}" is over the 10 MB attachment limit.`);
      return;
    }
    setFiles((prev) => {
      const combined = [...prev, ...incoming];
      if (combined.length > MAX_FILES) {
        setError(`You can attach up to ${MAX_FILES} files.`);
        return prev;
      }
      return combined;
    });
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!to.trim() || !subject.trim()) {
      setError("Give the email a recipient and a subject.");
      return;
    }
    setSubmitting(true);
    try {
      await ticketsApi.create(
        {
          fromName: to.trim(),
          subject: subject.trim(),
          channel: "EMAIL",
          body: body.trim() || undefined,
          hasAttachment: files.length > 0,
        },
        files,
      );
      onCreated();
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send the email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="gform" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gf-sheet">
        <div className="gf-hd">
          <h2>New email</h2>
          <span className="gf-x" onClick={onClose}>&times;</span>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="gf-body">
            <div className="frm">
              <label className="fld w2">
                <span className="lbl">To</span>
                <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient name or email" autoFocus />
              </label>
              <label className="fld w2">
                <span className="lbl">Subject</span>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
              </label>
              <label className="fld w2">
                <span className="lbl">Message</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" />
              </label>
            </div>

            {files.length > 0 && (
              <div className="cfiles">
                {files.map((f, i) => (
                  <span className="att" key={`${f.name}-${i}`}>
                    <span className="ft" style={{ background: "#6b7a90" }}>
                      {f.name.split(".").pop()?.slice(0, 3).toUpperCase() || "FILE"}
                    </span>
                    <span>
                      <span className="fn">{f.name}</span>
                      <span className="fs">{formatSize(f.size)}</span>
                    </span>
                    <b onClick={() => removeFile(i)} title="Remove">&times;</b>
                  </span>
                ))}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <span className="btn sm" style={{ marginTop: 10 }} onClick={() => fileInputRef.current?.click()}>
              📎 Attach files
            </span>

            {error && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#9c2c2c", background: "#fbe9e9", borderRadius: 7, padding: "8px 10px" }}>
                {error}
              </div>
            )}
          </div>
          <div className="gf-ft">
            <span className="btn sm" onClick={onClose}>Cancel</span>
            <button type="submit" className="btn sm pri" disabled={submitting} style={{ marginLeft: "auto" }}>
              {submitting ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

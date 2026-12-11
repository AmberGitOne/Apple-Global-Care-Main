"use client";

import { useState } from "react";
import { ticketsApi, labelsApi, ApiError, type Ticket, type TicketChannel, type TicketPriority, type TicketStatus } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { useTickets } from "./useTickets";
import TicketDetailPanel from "./TicketDetailPanel";
import TicketComposeModal from "./TicketComposeModal";
import {
  FOLDER_TABS,
  CHANNEL_LABEL,
  DESK_LABEL,
  DESK_COLOUR,
  STATUS_LABEL,
  STATUS_PILL_STYLE,
  shade,
  formatRelativeTime,
} from "./ticket-constants";

/**
 * Real, API-backed replacement for the legacy "tickets" screen (All tickets /
 * Service Desk mailbox). Ported from the static HTML in
 * extracted/screens/tickets.html + the legacy runtime's renderList()/bulk()
 * logic (frontend/src/lib/legacy/runtime.js), but every read/write now goes
 * through @/lib/api's ticketsApi instead of localStorage. Reuses the exact
 * same crm.css classes (.mailbar, .seg, .fchip, .gm table, .pager, ...) so it
 * is visually identical to the rest of the still-static screens.
 */
export default function TicketsScreen() {
  const t = useTickets();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [labelBusy, setLabelBusy] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);

  const selectedIds = Object.keys(selected).filter((id) => selected[id]);
  const activeFilterCount =
    (t.filters.channel ? 1 : 0) +
    (t.filters.priority ? 1 : 0) +
    (t.filters.unreadOnly ? 1 : 0) +
    (t.filters.hasAttachment ? 1 : 0);

  function toggleSelect(id: string) {
    setSelected((s) => ({ ...s, [id]: !s[id] }));
  }
  function toggleSelectAll() {
    const allSelected = t.tickets.length > 0 && t.tickets.every((tk) => selected[tk.id]);
    const next: Record<string, boolean> = {};
    if (!allSelected) t.tickets.forEach((tk) => (next[tk.id] = true));
    setSelected(next);
  }
  async function toggleStar(tk: Ticket, e: React.MouseEvent) {
    e.stopPropagation();
    await ticketsApi.update(tk.id, { starred: !tk.starred });
    // Silent: the list is visible right now — starring a row shouldn't
    // replace the whole table with a loading row for a moment.
    t.refreshSilently();
  }

  // Row-level dustbin button (visible on hover via crm.css's .rowdel rule).
  // Mirrors Gmail's own row-hover delete: in any normal folder this is a
  // soft delete (moves to Trash, undoable), but while already viewing Trash
  // it permanently purges instead — same two behaviours already offered by
  // the bulk toolbar and the detail panel's Delete/Delete forever buttons,
  // just reachable without opening the ticket first.
  async function deleteRow(tk: Ticket, e: React.MouseEvent) {
    e.stopPropagation();
    if (t.folder === "TRASH") {
      if (!window.confirm("Permanently delete this ticket? This cannot be undone.")) return;
      await ticketsApi.purge(tk.id);
    } else {
      await ticketsApi.remove(tk.id);
    }
    t.refreshSilently();
  }

  async function runBulk(action: "star" | "spam" | "close" | "trash" | "mark" | "restore") {
    if (!selectedIds.length) return;
    setBulkBusy(true);
    try {
      if (action === "mark") {
        await Promise.all(selectedIds.map((id) => ticketsApi.open(id)));
      } else if (action === "star") {
        await ticketsApi.bulkUpdate(selectedIds, { starred: true });
      } else if (action === "spam") {
        await ticketsApi.bulkUpdate(selectedIds, { folder: "SPAM" });
      } else if (action === "close") {
        await ticketsApi.bulkUpdate(selectedIds, { folder: "CLOSED" });
      } else if (action === "trash") {
        await ticketsApi.bulkUpdate(selectedIds, { folder: "TRASH" });
      } else if (action === "restore") {
        // bulkUpdate has no per-row validation, so restoring straight back to
        // Inbox is fine here even though it's folder TRASH -> INBOX, same as
        // TicketDetailPanel's single-ticket restore button.
        await ticketsApi.bulkUpdate(selectedIds, { folder: "INBOX" });
      }
      setSelected({});
      t.refreshSilently();
    } finally {
      setBulkBusy(false);
    }
  }

  // Permanently deletes every ticket currently ticked — only ever offered
  // while viewing Trash (see the bulk toolbar below), mirroring Gmail's
  // "Delete forever". Has no bulk backend endpoint, so this runs one
  // DELETE /tickets/:id/purge per selected row.
  async function purgeSelected() {
    if (!selectedIds.length) return;
    if (!window.confirm(`Permanently delete ${selectedIds.length} ticket${selectedIds.length === 1 ? "" : "s"}? This cannot be undone.`)) {
      return;
    }
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => ticketsApi.purge(id)));
      setSelected({});
      t.refreshSilently();
    } finally {
      setBulkBusy(false);
    }
  }

  const LABEL_COLOURS = ["#1d4ed8", "#0e7c8c", "#1e7d34", "#9c6b00", "#9c2c2c", "#5b21b6", "#6b7a90"];

  async function createLabel() {
    const name = newLabelName.trim();
    if (!name) return;
    setLabelBusy(true);
    setLabelError(null);
    try {
      const colour = LABEL_COLOURS[t.labels.length % LABEL_COLOURS.length];
      await labelsApi.create({ name, colour });
      setNewLabelName("");
      t.refreshSilently();
    } catch (e) {
      setLabelError(e instanceof ApiError ? e.message : "Could not create label.");
    } finally {
      setLabelBusy(false);
    }
  }

  async function deleteLabel(id: string) {
    if (!window.confirm("Delete this label? It will be removed from every ticket that has it.")) return;
    setLabelBusy(true);
    try {
      await labelsApi.remove(id);
      if (t.labelId === id) t.setLabelId(undefined);
      t.refreshSilently();
    } finally {
      setLabelBusy(false);
    }
  }

  if (openTicketId) {
    return (
      <TicketDetailPanel
        ticketId={openTicketId}
        // Already-loaded row from the list — lets the panel render the
        // header/subject/thread-so-far instantly instead of a blank
        // "Loading ticket…" screen while it separately fetches the full
        // detail (messages, in case the list's lighter payload omitted them).
        initialTicket={t.tickets.find((tk) => tk.id === openTicketId)}
        allLabels={t.labels}
        onClose={() => {
          setOpenTicketId(null);
          // Silent, not refresh(): the list is about to become visible again
          // right now — it should just show the up-to-date data in place
          // (e.g. this ticket now marked read), not a "Loading tickets…" flash
          // over a list that was already loaded a moment ago.
          t.refreshSilently();
        }}
        // Silent here too: every action inside the detail panel (reply,
        // status change, label toggle, trash/restore/purge) fires this while
        // the list table isn't even rendered — using refresh() would still
        // set `loading = true` on the shared hook, so if that fetch were
        // still in flight the moment "Back to list" is clicked, the list
        // would flash its loading row right as it reappears.
        onChanged={t.refreshSilently}
      />
    );
  }

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts — also critical
    // here specifically because this screen's own pager uses literal "‹"/"›"
    // labels, which genericAction() pattern-matches to drive its own
    // (legacy, localStorage-backed) PAGE variable instead of this
    // component's real t.page/t.setPage state.
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="card">
        <div className="mailbar">
          <div className="seg">
            {FOLDER_TABS.map((f) => (
              <span
                key={f.key}
                className={`fchip${t.folder === f.key ? " on" : ""}`}
                onClick={() => t.setFolder(f.key)}
              >
                <span>{f.label}</span>
                <span className="n">{t.folderCounts[f.key] ?? 0}</span>
              </span>
            ))}
          </div>
          <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className={`fchip${t.labelId ? " on" : ""}`}
              style={{ position: "relative" }}
              onClick={() => setShowLabels((s) => !s)}
            >
              Folders &amp; labels
            </span>
            <span
              className="btn pri"
              style={{ height: 36, padding: "0 16px", borderRadius: 9 }}
              onClick={() => setComposing(true)}
            >
              Compose
            </span>
          </span>
        </div>

        {showLabels && (
          <div className="mailbar filters" style={{ flexWrap: "wrap", gap: 8 }}>
            <span
              className={`fchip${!t.labelId ? " on" : ""}`}
              onClick={() => t.setLabelId(undefined)}
            >
              All tickets
            </span>
            {t.labels.map((l) => (
              <span
                key={l.id}
                className={`fchip${t.labelId === l.id ? " on" : ""}`}
                style={{ gap: 6 }}
              >
                <span
                  onClick={() => t.setLabelId(t.labelId === l.id ? undefined : l.id)}
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <i style={{ width: 8, height: 8, borderRadius: "50%", background: l.colour, display: "inline-block" }} />
                  {l.name}
                </span>
                <span
                  className="dim"
                  style={{ cursor: "pointer", fontSize: 13 }}
                  onClick={(e) => { e.stopPropagation(); deleteLabel(l.id); }}
                  title="Delete label"
                >
                  &times;
                </span>
              </span>
            ))}
            <span className="findbox" style={{ maxWidth: 200 }}>
              <input
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                placeholder="New label name"
                onKeyDown={(e) => e.key === "Enter" && createLabel()}
              />
            </span>
            <span
              className="btn sm"
              style={{ opacity: labelBusy ? 0.6 : 1, pointerEvents: labelBusy ? "none" : "auto" }}
              onClick={createLabel}
            >
              Add label
            </span>
            {labelError && <span style={{ fontSize: 12, color: "#9c2c2c" }}>{labelError}</span>}
          </div>
        )}

        <div className="mailbar find">
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className={`cb${t.tickets.length > 0 && t.tickets.every((tk) => selected[tk.id]) ? " on" : ""}`}
              onClick={toggleSelectAll}
            >
              {t.tickets.length > 0 && t.tickets.every((tk) => selected[tk.id]) ? "✓" : ""}
            </span>
            <span className="dim" style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>
              {selectedIds.length ? `${selectedIds.length} selected` : "None selected"}
            </span>
          </span>
          <span className="findbox">
            <input
              value={t.q}
              onChange={(e) => t.setQ(e.target.value)}
              placeholder="Search tickets, people, subjects or ticket numbers"
            />
          </span>
          <span
            className={`fchip${t.status === "" && !t.filters.unreadOnly ? " on" : ""}`}
            onClick={() => { t.setStatus(""); t.setFilters({ ...t.filters, unreadOnly: false }); }}
          >
            All
          </span>
          <span
            className={`fchip${t.filters.unreadOnly ? " on" : ""}`}
            onClick={() => t.setFilters({ ...t.filters, unreadOnly: !t.filters.unreadOnly })}
          >
            New
          </span>
          <span
            className={`fchip${t.status === "OPEN" ? " on" : ""}`}
            onClick={() => t.setStatus(t.status === "OPEN" ? "" : "OPEN")}
          >
            Unanswered
          </span>
          <select
            className="dd"
            value={t.status}
            onChange={(e) => t.setStatus(e.target.value as TicketStatus | "")}
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="ANSWERED">Answered</option>
            <option value="QUOTATION_SENT">Quotation Sent</option>
            <option value="FOLLOW_UP">Follow-up</option>
            <option value="DEAL_CLOSED">Deal Closed</option>
          </select>
          <span className={`fchip tf${activeFilterCount ? " on" : ""}`} onClick={() => setShowFilters((s) => !s)}>
            <span>Filter</span>
            <span className="n">{activeFilterCount || ""}</span>
          </span>
          <span className="pager">
            <span className="dim">
              {t.total ? `${(t.page - 1) * t.pageSize + 1} – ${Math.min(t.total, t.page * t.pageSize)} of ${t.total}` : "0"}
            </span>
            <span className={`btn sm gh${t.page <= 1 ? " off" : ""}`} onClick={() => t.page > 1 && t.setPage(t.page - 1)}>‹</span>
            <span className={`btn sm gh${t.page >= t.pages ? " off" : ""}`} onClick={() => t.page < t.pages && t.setPage(t.page + 1)}>›</span>
          </span>
        </div>

        {showFilters && (
          <div className="mailbar filters">
            <select
              className="dd"
              value={t.filters.channel}
              onChange={(e) => t.setFilters({ ...t.filters, channel: e.target.value as TicketChannel | "" })}
            >
              <option value="">Channel: any</option>
              {(Object.keys(CHANNEL_LABEL) as TicketChannel[]).map((c) => (
                <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>
              ))}
            </select>
            <select
              className="dd"
              value={t.filters.priority}
              onChange={(e) => t.setFilters({ ...t.filters, priority: e.target.value as TicketPriority | "" })}
            >
              <option value="">Priority: any</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
              <option value="LOW">Low</option>
            </select>
            <span
              className={`fchip tf${t.filters.unreadOnly ? " on" : ""}`}
              onClick={() => t.setFilters({ ...t.filters, unreadOnly: !t.filters.unreadOnly })}
            >
              Unread only
            </span>
            <span
              className={`fchip tf${t.filters.hasAttachment ? " on" : ""}`}
              onClick={() => t.setFilters({ ...t.filters, hasAttachment: !t.filters.hasAttachment })}
            >
              Has attachment
            </span>
            {activeFilterCount > 0 && (
              <span className="act" onClick={() => t.setFilters({ channel: "", priority: "", unreadOnly: false, hasAttachment: false })}>
                Clear filters
              </span>
            )}
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="mailbar tools">
            {t.folder === "TRASH" ? (
              <>
                <span className="btn sm" onClick={() => runBulk("restore")}>Restore</span>
                <span className="btn sm gh" style={{ color: "#9c2c2c" }} onClick={purgeSelected}>Delete forever</span>
              </>
            ) : (
              <>
                <span className="btn sm" onClick={() => runBulk("mark")}>Mark read</span>
                <span className="btn sm" onClick={() => runBulk("star")}>Star</span>
                <span className="btn sm" onClick={() => runBulk("spam")}>Spam</span>
                <span className="btn sm" onClick={() => runBulk("close")}>Close</span>
                <span className="btn sm gh" onClick={() => runBulk("trash")}>Trash</span>
              </>
            )}
            <span className="dim" style={{ fontSize: 11.5, marginLeft: "auto" }}>
              {bulkBusy ? "Working…" : "Acts on every ticket you have ticked"}
            </span>
          </div>
        )}

        <table className="gm">
          <tbody>
            {t.loading && (
              <tr><td style={{ padding: 22, color: "#8b98ab" }}>Loading tickets…</td></tr>
            )}
            {!t.loading && t.error && (
              <tr><td style={{ padding: 22, color: "#9c2c2c" }}>{t.error}</td></tr>
            )}
            {!t.loading && !t.error && t.tickets.length === 0 && (
              <tr><td style={{ padding: 22, color: "#8b98ab" }}>
                {t.q ? `No tickets match "${t.q}".` : "Nothing in this folder."}
              </td></tr>
            )}
            {!t.loading && !t.error && t.tickets.map((tk) => (
              <tr
                key={tk.id}
                className={`${tk.unread ? "ur" : "rd"}${selected[tk.id] ? " sel" : ""}`}
                onClick={() => setOpenTicketId(tk.id)}
              >
                <td style={{ width: 44, paddingLeft: 16, overflow: "visible" }}>
                  <span
                    className={`cb${selected[tk.id] ? " on" : ""}`}
                    onClick={(e) => { e.stopPropagation(); toggleSelect(tk.id); }}
                  >
                    {selected[tk.id] ? "✓" : ""}
                  </span>
                </td>
                <td style={{ width: 26 }}>
                  <span className={`st${tk.starred ? " on" : ""}`} onClick={(e) => toggleStar(tk, e)}>★</span>
                </td>
                <td style={{ width: 14 }}>{tk.unread && <span className="udot" />}</td>
                <td style={{ width: 210 }}>
                  <span className="who">{tk.fromName}</span>
                </td>
                <td>
                  <span className="subj">{tk.subject}</span>
                  {tk.labels.length > 0 && (
                    <span style={{ display: "inline-flex", gap: 4, marginLeft: 8, verticalAlign: "middle" }}>
                      {tk.labels.map(({ label }) => (
                        <span
                          key={label.id}
                          className="tag"
                          style={{ background: shade(label.colour, 0.85), color: label.colour, fontSize: 10 }}
                        >
                          {label.name}
                        </span>
                      ))}
                    </span>
                  )}
                  {tk.preview && <span className="prev"> — {tk.preview}</span>}
                </td>
                <td style={{ width: 150 }}>
                  {tk.desk && (
                    <span className="dlbl" style={{ background: shade(DESK_COLOUR[tk.desk], 0.88), color: shade(DESK_COLOUR[tk.desk], -0.35) }}>
                      <i style={{ background: DESK_COLOUR[tk.desk] }} />{DESK_LABEL[tk.desk]}
                    </span>
                  )}
                </td>
                <td style={{ width: 24 }}>{tk.hasAttachment && <span className="clip">📎</span>}</td>
                <td style={{ width: 110 }}>
                  <span className="tag" style={STATUS_PILL_STYLE[tk.status]}>
                    {STATUS_LABEL[tk.status]}
                  </span>
                </td>
                <td style={{ width: 150 }} className="num when">{formatRelativeTime(tk.lastMessageAt)}</td>
                <td style={{ width: 40, paddingRight: 12, textAlign: "right", overflow: "visible" }}>
                  <span
                    className="rowdel"
                    title={t.folder === "TRASH" ? "Delete forever" : "Delete"}
                    onClick={(e) => deleteRow(tk, e)}
                  >
                    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 5.5h13M8 5.5V3.6h4v1.9M5.2 5.5l.8 10.6a1.2 1.2 0 0 0 1.2 1.1h5.6a1.2 1.2 0 0 0 1.2-1.1l.8-10.6M8.4 8.6v5M11.6 8.6v5"/>
                    </svg>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ padding: "10px 14px", borderTop: "1px solid #e7ecf3", fontSize: 12, color: "#55637a" }}>
          Unread in bold · {t.folderCounts.INBOX ?? 0} in inbox
        </div>
      </div>

      {composing && (
        <TicketComposeModal onClose={() => setComposing(false)} onCreated={t.refreshSilently} />
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { ticketsApi, type Ticket, type TicketChannel, type TicketPriority } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { useTickets } from "./useTickets";
import TicketDetailPanel from "./TicketDetailPanel";
import TicketComposeModal from "./TicketComposeModal";
import {
  FOLDER_TABS,
  CHANNEL_LABEL,
  CHANNEL_COLOUR,
  DESK_LABEL,
  DESK_COLOUR,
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
    t.refresh();
  }

  async function runBulk(action: "star" | "spam" | "close" | "trash" | "mark") {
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
      }
      setSelected({});
      t.refresh();
    } finally {
      setBulkBusy(false);
    }
  }

  if (openTicketId) {
    return (
      <TicketDetailPanel
        ticketId={openTicketId}
        onClose={() => {
          setOpenTicketId(null);
          t.refresh();
        }}
        onChanged={t.refresh}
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
              className="btn pri"
              style={{ height: 36, padding: "0 16px", borderRadius: 9 }}
              onClick={() => setComposing(true)}
            >
              Compose
            </span>
          </span>
        </div>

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
            <span className="btn sm" onClick={() => runBulk("mark")}>Mark read</span>
            <span className="btn sm" onClick={() => runBulk("star")}>Star</span>
            <span className="btn sm" onClick={() => runBulk("spam")}>Spam</span>
            <span className="btn sm" onClick={() => runBulk("close")}>Close</span>
            <span className="btn sm gh" onClick={() => runBulk("trash")}>Trash</span>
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
                  <span className="kind">{tk.fromKind}</span>
                </td>
                <td>
                  <span className="subj">{tk.subject}</span>
                  {tk.preview && <span className="prev"> — {tk.preview}</span>}
                </td>
                <td style={{ width: 150 }}>
                  {tk.desk ? (
                    <span className="dlbl" style={{ background: shade(DESK_COLOUR[tk.desk], 0.88), color: shade(DESK_COLOUR[tk.desk], -0.35) }}>
                      <i style={{ background: DESK_COLOUR[tk.desk] }} />{DESK_LABEL[tk.desk]}
                    </span>
                  ) : (
                    <span className="dlbl" style={{ background: "#eff2f6", color: "#7a8698" }}>
                      <i style={{ background: "#9aa6b6" }} />Unassigned
                    </span>
                  )}
                </td>
                <td style={{ width: 104 }}>
                  <span className="chan"><i style={{ background: CHANNEL_COLOUR[tk.channel] }} />{CHANNEL_LABEL[tk.channel]}</span>
                </td>
                <td style={{ width: 24 }}>{tk.hasAttachment && <span className="clip">📎</span>}</td>
                <td style={{ width: 78, paddingRight: 16 }} className="num when">{formatRelativeTime(tk.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ padding: "10px 14px", borderTop: "1px solid #e7ecf3", fontSize: 12, color: "#55637a" }}>
          Unread in bold · {t.folderCounts.INBOX ?? 0} in inbox
        </div>
      </div>

      {composing && (
        <TicketComposeModal onClose={() => setComposing(false)} onCreated={t.refresh} />
      )}
    </div>
  );
}

"use client";

import { useSalesDashboard } from "./useSalesDashboard";
import DSalesDeptTabs from "./DSalesDeptTabs";
import DSalesStaticTop from "./DSalesStaticTop";
import DSalesStaticAttendance from "./DSalesStaticAttendance";
import { CHANNEL_LABEL, CHANNEL_TAG_CLASS, formatRelativeTime } from "@/components/screens/tickets/ticket-constants";
import DocumentsListCard from "@/components/screens/documents/DocumentsListCard";

/**
 * Real, API-backed replacement for the legacy "dsales" screen (Sales team
 * dashboard). The top KPI row ("Open opportunities", "Quotes awaiting a
 * decision", "Won this month") and the "Dedicated support inbox" card are now
 * driven by quotesApi/ticketsApi instead of the legacy demo's hard-coded
 * 46/$4.24M/37/38% figures and static inbox rows. "Quotes sent" (a fixed
 * historical chart), "Who is carrying what" and "Attendance today" stay
 * static — none has a backing API yet (no owner-workload/attendance module
 * exists on the backend).
 */
export default function DSalesScreen() {
  const s = useSalesDashboard();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <DSalesDeptTabs />

      <div className="row">
        <div className="kpi">
          <div className="k">Open opportunities</div>
          <div className="v">{s.loading ? "—" : s.kpis.openOpportunities}</div>
          <div className="cmp"><span>quotes sent, not yet decided or accepted</span></div>
        </div>
        <div className="kpi">
          <div className="k">Quotes awaiting a decision</div>
          <div className="v">{s.loading ? "—" : s.kpis.quotesAwaitingDecision}</div>
          <div className="cmp"><span>sent, no response yet</span></div>
        </div>
        <div className="kpi">
          <div className="k">Won this month</div>
          <div className="v">{s.loading ? "—" : `${s.kpis.wonThisMonthPct}%`}</div>
          <div className="cmp"><span>of quotes sent, accepted</span></div>
        </div>
      </div>

      <DSalesStaticTop />

      <div className="card">
        <div className="ch">
          <h2>Dedicated support inbox</h2>
          <span className="sub">every enquiry routed to Sales lands here</span>
          <span className="act" data-deskinbox="sales">Open the inbox</span>
        </div>
        <table className="roomy">
          <tbody>
            {s.loading && (
              <tr><td style={{ padding: 18, color: "#8b98ab" }}>Loading…</td></tr>
            )}
            {!s.loading && s.error && (
              <tr><td style={{ padding: 18, color: "#9c2c2c" }}>{s.error}</td></tr>
            )}
            {!s.loading && !s.error && s.inbox.length === 0 && (
              <tr><td style={{ padding: 18, color: "#8b98ab" }}>Nothing in the Sales inbox right now.</td></tr>
            )}
            {!s.loading && !s.error && s.inbox.map((tk) => (
              <tr key={tk.id} data-deskinbox="sales">
                <td className="mono">{tk.code}</td>
                <td><b>{tk.fromName}</b></td>
                <td>{tk.subject}</td>
                <td><span className={`tag ${CHANNEL_TAG_CLASS[tk.channel]}`}>{CHANNEL_LABEL[tk.channel]}</span></td>
                <td style={{ textAlign: "right" }}><span className="mono">{formatRelativeTime(tk.updatedAt)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: "12px 18px", borderTop: "1px solid #e7ecf3", display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: "#55637a" }}>
          <span>{s.inboxTotal} open in the Sales inbox · replies go out on the channel the enquiry arrived on.</span>
        </div>
      </div>

      {/* Proforma Invoice section — create from template, view list, preview & send */}
      <DocumentsListCard type="PROFORMA_INVOICE" />

        {/* Quotation section — same template as the Proforma Invoice */}
        <DocumentsListCard type="QUOTATION" />

      <DSalesStaticAttendance />
    </div>
  );
}

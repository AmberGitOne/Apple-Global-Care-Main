"use client";

import { useAccountsDashboard } from "./useAccountsDashboard";
import DAcctDeptTabs from "./DAcctDeptTabs";
import DAcctStaticTop from "./DAcctStaticTop";
import DAcctStaticAttendance from "./DAcctStaticAttendance";
import { CHANNEL_LABEL, CHANNEL_TAG_CLASS, formatRelativeTime } from "@/components/screens/tickets/ticket-constants";
import { formatCurrency } from "@/components/screens/accounts/account-constants";

/**
 * Real, API-backed replacement for the legacy "dacct" screen (Accounts team
 * dashboard). The top KPI row ("Invoices to raise", "Overdue receivables",
 * "Payments to reconcile") and the "Accounts work" inbox card are now driven
 * by ordersApi (grouped by Order.payment status)/ticketsApi instead of the
 * legacy demo's hard-coded 14/$214K/9/34d figures and static rows. "Cash
 * collected" (a fixed historical chart), "Who is carrying what" and
 * "Attendance today" stay static — none has a backing API yet.
 */
export default function DAcctScreen() {
  const d = useAccountsDashboard();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <DAcctDeptTabs />

      <div className="row">
        <div className="kpi">
          <div className="k">Invoices to raise</div>
          <div className="v">{d.loading ? "—" : d.kpis.invoicesToRaise}</div>
          <div className="cmp"><span>orders awaiting payment</span></div>
        </div>
        <div className="kpi">
          <div className="k">Overdue receivables</div>
          <div className="v">{d.loading ? "—" : formatCurrency(d.kpis.overdueReceivables)}</div>
          <div className="cmp"><span>orders flagged overdue</span></div>
        </div>
        <div className="kpi">
          <div className="k">Payments to reconcile</div>
          <div className="v">{d.loading ? "—" : d.kpis.paymentsToReconcile}</div>
          <div className="cmp"><span>partially paid orders</span></div>
        </div>
      </div>

      <DAcctStaticTop />

      <div className="card">
        <div className="ch">
          <h2>Dedicated support inbox</h2>
          <span className="sub">every enquiry routed to Accounts lands here</span>
          <span className="act" data-deskinbox="accounts">Open the inbox</span>
        </div>
        <table className="roomy">
          <tbody>
            {d.loading && (
              <tr><td style={{ padding: 18, color: "#8b98ab" }}>Loading…</td></tr>
            )}
            {!d.loading && d.error && (
              <tr><td style={{ padding: 18, color: "#9c2c2c" }}>{d.error}</td></tr>
            )}
            {!d.loading && !d.error && d.inbox.length === 0 && (
              <tr><td style={{ padding: 18, color: "#8b98ab" }}>Nothing in the Accounts inbox right now.</td></tr>
            )}
            {!d.loading && !d.error && d.inbox.map((tk) => (
              <tr key={tk.id} data-deskinbox="accounts">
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
          <span>{d.inboxTotal} open in the Accounts inbox · replies go out on the channel the enquiry arrived on.</span>
        </div>
      </div>

      <DAcctStaticAttendance />
    </div>
  );
}

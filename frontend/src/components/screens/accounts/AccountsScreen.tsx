"use client";

import { useState } from "react";
import { customerAccountsApi, type CustomerAccount } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { useCustomerAccounts } from "./useCustomerAccounts";
import AccountForm from "./AccountForm";
import DocumentsListCard from "@/components/screens/documents/DocumentsListCard";
import { STATUS_LABEL, STATUS_TAG_CLASS, LICENCE_LABEL, LICENCE_TAG_CLASS, formatCurrency } from "./account-constants";

/**
 * Real, API-backed replacement for the legacy "accounts" screen (Customers
 * tab). Ported from extracted/screens/accounts.html, but the KPI row and the
 * Accounts table are now driven by @/lib/api's customerAccountsApi instead of
 * static demo rows. "Who we supply" / "What blocks an order" are kept as
 * static informational cards (no backend module backs that content — it's
 * fixed business-process text in the original, not live data).
 */
export default function AccountsScreen() {
  const a = useCustomerAccounts();
  const [editing, setEditing] = useState<CustomerAccount | null | "new">(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  async function handleRemove(id: string) {
    await customerAccountsApi.remove(id);
    setConfirmRemove(null);
    a.refresh();
  }

  const supplyShare: [string, number, number][] = [
    ["Hospitals and health systems", 34, 100],
    ["Government and tender", 22, 64],
    ["Distributors and B2B", 19, 55],
    ["Clinics and prescribers", 14, 41],
    ["Patients direct", 8, 23],
    ["NGOs and foundations", 3, 8],
  ];

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts: stops this
    // screen's own Add/Edit/Remove/pagination clicks from falling into the
    // legacy runtime's generic "add a row" catch-all, while still letting
    // this screen's real [data-go] tabs (Products/Customers/Price book/
    // Stock, and "Institutional") bubble to the legacy router as normal.
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="tabs" style={{ padding: "0 10px", overflowX: "auto" }}>
        <div className="tab" data-go="catalogue">Products</div>
        <div className="tab on" data-go="accounts">Customers</div>
        <div className="tab" data-go="pricebook">Price book</div>
        <div className="tab" data-go="stock">Stock &amp; batches</div>
      </div>

      <div className="row">
        <div className="kpi">
          <div className="k">Active accounts</div>
          <div className="v">{a.kpis.activeAccounts}</div>
          <div className="cmp"><span>of {a.total} total</span></div>
        </div>
        <div className="kpi">
          <div className="k">Credit exposure</div>
          <div className="v">{formatCurrency(a.kpis.creditExposure)}</div>
          <div className="cmp"><span>across all accounts</span></div>
        </div>
        <div className="kpi">
          <div className="k">Over their limit</div>
          <div className="v">{a.kpis.overLimit}</div>
          <div className="cmp"><span>held until cleared</span></div>
        </div>
        <div className="kpi">
          <div className="k">Licence renewals due</div>
          <div className="v">{a.kpis.licenceRenewalsDue}</div>
          <div className="cmp"><span>chase before expiry</span></div>
        </div>
      </div>

      <div className="stack">
        <div className="card fill">
          <div className="ch">
            <h2>Who we supply</h2>
            <span className="sub">share of order value, year to date</span>
            <span className="act" data-go="institutional">Institutional</span>
          </div>
          <div className="pad" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12, fontSize: 12.5 }}>
            {supplyShare.map(([label, pct, width]) => (
              <div key={label}>
                <div style={{ display: "flex" }}>
                  <span>{label}</span>
                  <span className="mono dim" style={{ marginLeft: "auto" }}>{pct}%</span>
                </div>
                <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${width}%` }} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="card fill">
          <div className="ch"><h2>What blocks an order</h2><span className="sub">checked before anything is promised</span></div>
          <div className="pad" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12, fontSize: 12.5 }}>
            <div style={{ display: "flex", gap: 10 }}><span className="ck ok">✓</span><span><b>Credit</b> — exposure against limit, and any invoice more than 30 days late.</span></div>
            <div style={{ display: "flex", gap: 10 }}><span className="ck ok">✓</span><span><b>Licence</b> — a valid wholesale or pharmacy licence for the destination, in date.</span></div>
            <div style={{ display: "flex", gap: 10 }}><span className="ck ok">✓</span><span><b>Sanctions and KYC</b> — the account, its owners and the ship-to country screened again.</span></div>
            <div style={{ display: "flex", gap: 10 }}><span className="ck ok">✓</span><span><b>Ship-to</b> — an address that can receive and store the product&#39;s class.</span></div>
            <div className="hr" />
            <div className="dim" style={{ fontSize: 12 }}>Any one of these failing holds the order at processing with the reason on the record, rather than surfacing at dispatch.</div>
          </div>
        </div>

        {/* Proforma Invoice section */}
        <DocumentsListCard type="PROFORMA_INVOICE" />

        {/* Quotation section — same template as the Proforma Invoice */}
        <DocumentsListCard type="QUOTATION" />

        <div className="card">
          <div className="ch">
            <h2>Accounts</h2>
            <span className="sub">{a.total ? `${a.accounts.length} of ${a.total}` : "live"}</span>
            <span className="act" onClick={() => setEditing(editing ? null : "new")}>Add an account</span>
          </div>

          {editing === "new" && (
            <AccountForm account={null} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); a.refresh(); }} />
          )}
          {editing && editing !== "new" && (
            <AccountForm account={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); a.refresh(); }} />
          )}

          <div className="pad" style={{ padding: "10px 18px", display: "flex", gap: 10, alignItems: "center" }}>
            <span className="findbox" style={{ maxWidth: 280 }}>
              <input value={a.q} onChange={(e) => a.setQ(e.target.value)} placeholder="Search accounts…" />
            </span>
          </div>

          <table className="roomy">
            <thead>
              <tr>
                <th>Account</th>
                <th>Type</th>
                <th>Country</th>
                <th className="num">Credit limit</th>
                <th className="num">Exposure</th>
                <th>Terms</th>
                <th>Licence</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {a.loading && (
                <tr><td colSpan={9} className="dim" style={{ padding: 22, textAlign: "center" }}>Loading accounts…</td></tr>
              )}
              {!a.loading && a.error && (
                <tr><td colSpan={9} style={{ padding: 22, textAlign: "center", color: "#9c2c2c" }}>{a.error}</td></tr>
              )}
              {!a.loading && !a.error && a.accounts.length === 0 && (
                <tr><td colSpan={9} className="dim" style={{ padding: 22, textAlign: "center" }}>
                  No accounts yet. Use <b>Add an account</b> to start.
                </td></tr>
              )}
              {!a.loading && !a.error && a.accounts.map((acc) => (
                <tr key={acc.id}>
                  <td><b>{acc.name}</b></td>
                  <td>{acc.type || "—"}</td>
                  <td>{acc.country || "—"}</td>
                  <td className="num">{formatCurrency(acc.creditLimit)}</td>
                  <td className="num">{formatCurrency(acc.exposure)}</td>
                  <td>{acc.terms || "—"}</td>
                  <td><span className={`tag ${LICENCE_TAG_CLASS[acc.licenceStatus]}`}>{LICENCE_LABEL[acc.licenceStatus]}</span></td>
                  <td><span className={`tag ${STATUS_TAG_CLASS[acc.status]}`}>{STATUS_LABEL[acc.status]}</span></td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {confirmRemove === acc.id ? (
                      <>
                        <span className="tag t-red">Remove?</span>{" "}
                        <span className="act" onClick={() => handleRemove(acc.id)}>Yes</span>
                        <span className="act" style={{ marginLeft: 8 }} onClick={() => setConfirmRemove(null)}>Keep</span>
                      </>
                    ) : (
                      <>
                        <span className="act" onClick={() => setEditing(acc)}>Edit</span>
                        <span className="act" style={{ marginLeft: 12 }} onClick={() => setConfirmRemove(acc.id)}>Remove</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {a.total > a.pageSize && (
            <div style={{ padding: "10px 18px", borderTop: "1px solid #e7ecf3", display: "flex", alignItems: "center", gap: 8 }}>
              <span className="dim" style={{ fontSize: 12 }}>
                {(a.page - 1) * a.pageSize + 1} – {Math.min(a.total, a.page * a.pageSize)} of {a.total}
              </span>
              <span className={`btn sm gh${a.page <= 1 ? " off" : ""}`} onClick={() => a.page > 1 && a.setPage(a.page - 1)}>‹</span>
              <span className={`btn sm gh${a.page >= a.pages ? " off" : ""}`} onClick={() => a.page < a.pages && a.setPage(a.page + 1)}>›</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

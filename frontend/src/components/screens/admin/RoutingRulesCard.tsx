"use client";

import { useEffect, useState } from "react";
import {
  routingRulesApi,
  slaTargetsApi,
  settingsApi,
  ApiError,
  type RoutingRule,
  type SlaTarget,
  type Department,
} from "@/lib/api";
import { DESK_LABEL, shade } from "@/components/screens/tickets/ticket-constants";
import { DESK_COLOUR } from "@/components/screens/tickets/ticket-constants";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";

// Desk options in the same order as the legacy <select id="ad-desk"> in
// extracted/screens/admin.html (Sales, Marketing, Support, Processing,
// Shipping, Pharmacy, Quality, Accounts, Legal, HR & admin, Sourcing,
// Warehouse) rather than the Department enum's declaration order.
const DESK_OPTIONS: Department[] = [
  "SALES",
  "MARKETING",
  "SUPPORT",
  "PROCESSING",
  "SHIPPING",
  "PHARMACY",
  "QUALITY",
  "ACCOUNTS",
  "LEGAL",
  "HR_ADMIN",
  "SOURCING",
  "WAREHOUSE",
];

function deskLabelChip(desk: Department) {
  const c = DESK_COLOUR[desk] ?? "#55637a";
  return (
    <span className="dlbl" style={{ background: shade(c, 0.88), color: shade(c, -0.35) }}>
      <i style={{ background: c }} />
      {DESK_LABEL[desk]}
    </span>
  );
}

/**
 * Real, API-backed replacement for the Admin screen's "Routing rules & desk
 * targets" card (extracted/screens/admin.html#ad-rules) — the live keyword →
 * desk rules that drive both the ticket auto-router (see
 * backend/src/tickets/tickets.service.ts's routeDesk()) and the per-desk
 * first-reply SLA clocks shown throughout the app. Ported from the legacy
 * runtime's renderAdmin() (frontend/src/lib/legacy/runtime.js), but every
 * read/write now goes through routingRulesApi/slaTargetsApi/settingsApi
 * instead of S.rules/S.sla/S.marginFloor in localStorage.
 */
export default function RoutingRulesCard() {
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [slaTargets, setSlaTargets] = useState<SlaTarget[]>([]);
  const [marginFloor, setMarginFloor] = useState<string>("10");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [newKeywords, setNewKeywords] = useState("");
  const [newDesk, setNewDesk] = useState<Department>("SUPPORT");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([routingRulesApi.list(), slaTargetsApi.list(), settingsApi.get("marginFloor")])
      .then(([r, s, mf]) => {
        setRules(r);
        setSlaTargets(s);
        if (mf) setMarginFloor(mf);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load routing rules"))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleAddRule() {
    if (!newKeywords.trim()) return;
    setSaving(true);
    try {
      await routingRulesApi.create({ keywords: newKeywords.trim(), desk: newDesk });
      setNewKeywords("");
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleMoveUp(id: string) {
    await routingRulesApi.moveUp(id);
    load();
  }

  async function handleRemove(id: string) {
    await routingRulesApi.remove(id);
    load();
  }

  async function handleSlaChange(desk: Department, firstReply: string) {
    setSlaTargets((prev) => prev.map((s) => (s.desk === desk ? { ...s, firstReply } : s)));
  }

  async function handleSlaBlur(desk: Department, firstReply: string) {
    await slaTargetsApi.upsert({ desk, firstReply });
  }

  async function handleSaveFloor() {
    const n = parseFloat(marginFloor);
    if (Number.isNaN(n) || n < 0 || n > 60) {
      setError("Give a floor between 0 and 60");
      return;
    }
    setError(null);
    await settingsApi.upsert("marginFloor", String(n));
  }

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts.
    <div className="card" id="ad-rules" onClick={stopGenericAction}>
      <div className="ch">
        <h2>Routing rules &amp; desk targets</h2>
        <span className="sub">live · drives Compose auto-routing, the quote margin floor and first-reply targets</span>
        <span className="act" onClick={() => setShowForm((s) => !s)}>Add a rule</span>
      </div>

      {showForm && (
        <div className="pad" style={{ padding: "14px 26px", background: "#f8fafd", borderBottom: "1px solid #eff2f6" }}>
          <div className="frm">
            <label className="fld w2">
              <span className="lbl">Keywords (separate with |)</span>
              <input
                value={newKeywords}
                onChange={(e) => setNewKeywords(e.target.value)}
                placeholder="visa|permit|customs"
              />
            </label>
            <label className="fld">
              <span className="lbl">Route to desk</span>
              <select value={newDesk} onChange={(e) => setNewDesk(e.target.value as Department)}>
                {DESK_OPTIONS.map((d) => (
                  <option key={d} value={d}>{DESK_LABEL[d]}</option>
                ))}
              </select>
            </label>
            <span className="btn sm pri" style={{ opacity: saving ? 0.6 : 1 }} onClick={handleAddRule}>
              {saving ? "Saving…" : "Save rule"}
            </span>
            <span className="btn sm" onClick={() => setShowForm(false)}>Cancel</span>
          </div>
        </div>
      )}

      <table className="roomy" style={{ tableLayout: "fixed" }}>
        <thead>
          <tr>
            <th style={{ width: "8%" }}>Order</th>
            <th>If the subject or message contains</th>
            <th style={{ width: "22%" }}>Goes to</th>
            <th style={{ width: "14%" }}></th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={4} className="dim" style={{ padding: 22, textAlign: "center" }}>Loading rules…</td></tr>
          )}
          {!loading && rules.length === 0 && (
            <tr><td colSpan={4} className="dim" style={{ padding: 22, textAlign: "center" }}>No rules — everything lands on Support.</td></tr>
          )}
          {!loading && rules.map((rl, i) => (
            <tr key={rl.id}>
              <td className="mono dim">{i + 1}</td>
              <td>
                {rl.keywords.split("|").map((k) => (
                  <span key={k} className="tag t-grey" style={{ margin: "0 4px 4px 0" }}>{k.trim()}</span>
                ))}
              </td>
              <td>{deskLabelChip(rl.desk)}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                {i > 0 && <span className="act" onClick={() => handleMoveUp(rl.id)}>Up</span>}
                <span className="act" style={{ marginLeft: 10 }} onClick={() => handleRemove(rl.id)}>Remove</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pad" style={{ padding: "16px 26px", borderTop: "1px solid #eff2f6", display: "flex", gap: 26, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="fld">
          <span className="lbl">Quote margin floor, %</span>
          <input style={{ width: 110 }} value={marginFloor} onChange={(e) => setMarginFloor(e.target.value)} />
        </label>
        <span className="btn sm pri" onClick={handleSaveFloor}>Save floor</span>
        <span className="dim" style={{ fontSize: 12 }}>
          A quote whose default option sits under this cannot be sent without the business head.
        </span>
      </div>

      {error && (
        <div style={{ padding: "0 26px 12px", fontSize: 12, color: "#9c2c2c" }}>{error}</div>
      )}

      <div className="ch" style={{ paddingTop: 4 }}>
        <h2 style={{ fontSize: 14 }}>First-reply targets by desk</h2>
        <span className="sub">hours or minutes · the ticket clock breaches past this</span>
      </div>
      <div className="pad" style={{ padding: "12px 26px 20px", display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: "10px 18px" }}>
        {slaTargets.map((s) => (
          <label key={s.desk} className="fld" style={{ minWidth: 0 }}>
            <span className="lbl">{DESK_LABEL[s.desk]}</span>
            <input
              style={{ width: "100%" }}
              value={s.firstReply}
              onChange={(e) => handleSlaChange(s.desk, e.target.value)}
              onBlur={(e) => handleSlaBlur(s.desk, e.target.value)}
            />
          </label>
        ))}
      </div>

      <div style={{ padding: "12px 26px", borderTop: "1px solid #e7ecf3", fontSize: 12, color: "#55637a" }}>
        Rules are tried top to bottom; the first match wins, and anything unmatched lands on Support. Every change is versioned and shows in the audit trail.
      </div>
    </div>
  );
}


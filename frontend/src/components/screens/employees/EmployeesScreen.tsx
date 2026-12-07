"use client";

import { useState } from "react";
import { employeesApi, type Employee } from "@/lib/api";
import { stopGenericAction } from "@/lib/legacy/stop-generic-action";
import { useEmployees } from "./useEmployees";
import EmployeeForm from "./EmployeeForm";
import { DEPARTMENT_LABEL, STATUS_LABEL, STATUS_TAG_CLASS, BENEFITS, BENEFIT_TAG_CLASS } from "./employee-constants";

/**
 * Real, API-backed replacement for the legacy "employees" screen (Employees &
 * Benefits). Ported from extracted/screens/employees.html + the legacy
 * runtime's renderEmployees()/empSave() (frontend/src/lib/legacy/runtime.js),
 * but every read/write now goes through employeesApi instead of
 * S.employees/S.emplog in localStorage. The "Recent changes by HR" log on the
 * right is kept as a short client-side session log (the backend has no audit
 * endpoint for this yet) rather than wired to a real API — everything else
 * (KPIs, the table, add/edit, benefit add/remove) is fully live.
 */
export default function EmployeesScreen() {
  const { employees, kpis, loading, error, refresh } = useEmployees();
  const [editing, setEditing] = useState<Employee | null | "new">(null);
  const [addingBenefitTo, setAddingBenefitTo] = useState<string | null>(null);
  const [pickedBenefit, setPickedBenefit] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [sessionLog, setSessionLog] = useState<{ text: string; at: string }[]>([]);

  function logChange(text: string) {
    setSessionLog((l) => [{ text, at: "just now" }, ...l].slice(0, 8));
  }

  async function handleAddBenefit(emp: Employee) {
    if (!pickedBenefit) return;
    await employeesApi.update(emp.id, { benefits: [...emp.benefits, pickedBenefit] });
    logChange(`<b>${emp.name}</b> — ${pickedBenefit} added`);
    setAddingBenefitTo(null);
    setPickedBenefit("");
    refresh();
  }

  async function handleRemoveBenefit(emp: Employee, benefit: string) {
    await employeesApi.update(emp.id, { benefits: emp.benefits.filter((b) => b !== benefit) });
    logChange(`<b>${emp.name}</b> — ${benefit} removed`);
    refresh();
  }

  // Note: the backend's /employees has no DELETE route — employee records
  // aren't destructively removable via the API (unlike the legacy demo's
  // S.employees.splice()). The closest honest equivalent is moving the
  // record to "Notice period", so the UI label says exactly that rather
  // than offering a "Remove" that doesn't actually delete anything.
  async function handleMoveToNotice(emp: Employee) {
    await employeesApi.update(emp.id, { status: "NOTICE_PERIOD" });
    logChange(`<b>${emp.name}</b> moved to notice period`);
    setConfirmDelete(null);
    refresh();
  }

  return (
    // See frontend/src/lib/legacy/stop-generic-action.ts.
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} onClick={stopGenericAction}>
      <div className="row" style={{ gap: 12 }}>
        <div className="kpi">
          <div className="k">On payroll</div>
          <div className="v">{loading ? "—" : kpis.onPayroll}</div>
          <div className="cmp"><span>salaried people on the master</span></div>
        </div>
        <div className="kpi">
          <div className="k">On probation</div>
          <div className="v">{loading ? "—" : kpis.onProbation}</div>
          <div className="cmp"><span>confirmation review due</span></div>
        </div>
        <div className="kpi">
          <div className="k">Records missing a document</div>
          <div className="v">{loading ? "—" : kpis.missingDocs}</div>
          <div className="cmp"><span>{kpis.missingDocs ? "chase before the next payroll" : "every record is complete"}</span></div>
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="ch">
            <h2>Employee records</h2>
            <span className="sub">live · HR adds or removes any benefit here</span>
            <span className="act" onClick={() => setEditing(editing ? null : "new")}>Add an employee</span>
          </div>

          {editing === "new" && (
            <EmployeeForm employee={null} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
          )}
          {editing && editing !== "new" && (
            <EmployeeForm employee={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
          )}

          <table className="roomy" style={{ tableLayout: "fixed" }}>
            <thead>
              <tr>
                <th style={{ width: "15%" }}>Employee</th>
                <th style={{ width: "14%" }}>Department</th>
                <th style={{ width: "12%" }}>Appointed</th>
                <th className="num" style={{ width: "11%" }}>Annual salary</th>
                <th className="num" style={{ width: "8%" }}>Leave left</th>
                <th style={{ width: "27%" }}>Benefits</th>
                <th style={{ width: "13%" }}></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="dim" style={{ padding: 26, textAlign: "center" }}>Loading…</td></tr>
              )}
              {!loading && error && (
                <tr><td colSpan={7} style={{ padding: 26, textAlign: "center", color: "#9c2c2c" }}>{error}</td></tr>
              )}
              {!loading && !error && employees.length === 0 && (
                <tr><td colSpan={7} className="dim" style={{ padding: 26, textAlign: "center" }}>
                  No employee records yet. Use <b>Add an employee</b> to start.
                </td></tr>
              )}
              {!loading && !error && employees.map((e) => (
                <tr key={e.id}>
                  <td>
                    <b>{e.name}</b>
                    <div style={{ marginTop: 3 }}>
                      <span className={`tag ${STATUS_TAG_CLASS[e.status]}`}>{STATUS_LABEL[e.status]}</span>
                      {!e.docsComplete && <span className="tag t-red" style={{ marginLeft: 4 }}>Document missing</span>}
                    </div>
                  </td>
                  <td>{DEPARTMENT_LABEL[e.department]}</td>
                  <td className="mono">{e.dateOfJoining || "—"}</td>
                  <td className="num mono">{e.salary || "—"}</td>
                  <td className="num mono">{e.leaveBalance || "0.0"}</td>
                  <td>
                    {e.benefits.map((b) => (
                      <span key={b} className={`tag ${BENEFIT_TAG_CLASS[b] || "t-grey"}`} style={{ margin: "0 5px 4px 0" }}>
                        {b}{" "}
                        <span style={{ cursor: "pointer", fontWeight: 600, opacity: 0.65 }} onClick={() => handleRemoveBenefit(e, b)}>×</span>
                      </span>
                    ))}
                    <div>
                      {addingBenefitTo === e.id ? (
                        e.benefits.length >= BENEFITS.length ? (
                          <span className="dim" style={{ fontSize: 11.5 }}>everything is already on</span>
                        ) : (
                          <span style={{ display: "inline-flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                            <select className="dd" style={{ height: 26, fontSize: 12 }} value={pickedBenefit} onChange={(ev) => setPickedBenefit(ev.target.value)}>
                              <option value="">Choose…</option>
                              {BENEFITS.filter((b) => !e.benefits.includes(b)).map((b) => (
                                <option key={b} value={b}>{b}</option>
                              ))}
                            </select>
                            <span className="act" onClick={() => handleAddBenefit(e)}>Add</span>
                            <span className="act" style={{ color: "#8b98ab" }} onClick={() => { setAddingBenefitTo(null); setPickedBenefit(""); }}>Cancel</span>
                          </span>
                        )
                      ) : (
                        <span className="act" style={{ fontSize: 11.5 }} onClick={() => setAddingBenefitTo(e.id)}>+ Add</span>
                      )}
                    </div>
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {confirmDelete === e.id ? (
                      <>
                        <span className="tag t-red">Move to notice?</span>{" "}
                        <span className="act" onClick={() => handleMoveToNotice(e)}>Yes</span>
                        <span className="act" style={{ marginLeft: 8 }} onClick={() => setConfirmDelete(null)}>Keep</span>
                      </>
                    ) : (
                      <>
                        <span className="act" onClick={() => setEditing(e)}>Edit</span>
                        <span className="act" style={{ marginLeft: 12 }} onClick={() => setConfirmDelete(e.id)}>Notice period</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: "12px 26px", borderTop: "1px solid #e7ecf3", fontSize: 12, color: "#55637a" }}>
            Removing a benefit ends it from the next payroll run and files the change against the employee.
          </div>
        </div>

        <div className="card fill">
          <div className="ch"><h2>Recent changes by HR</h2><span className="sub">this session</span></div>
          <div className="pad" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12, fontSize: 12.5 }}>
            {sessionLog.length === 0 && <div className="dim">No changes yet this session.</div>}
            {sessionLog.map((l, i) => (
              <div key={i} style={{ display: "flex", gap: 10 }}>
                <span className="pip" style={{ background: "var(--accent)", marginTop: 6 }} />
                <span dangerouslySetInnerHTML={{ __html: l.text }} /> <span className="dim">· {l.at}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

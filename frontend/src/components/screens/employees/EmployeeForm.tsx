"use client";

import { useState } from "react";
import { employeesApi, ApiError, type Employee, type Department, type EmploymentStatus } from "@/lib/api";
import { DEPARTMENT_OPTIONS, DEPARTMENT_LABEL, STATUS_OPTIONS, STATUS_LABEL } from "./employee-constants";

/**
 * Add/edit employee form — mirrors the legacy #emp-form (empFormOpen()/empSave())
 * but posts to the real backend (POST/PATCH /employees) instead of pushing
 * onto S.employees. A new employee always opens with PF already in `benefits`,
 * matching the legacy's `{id, ben: ["PF"]}` default ("PF opens automatically
 * on joining").
 */
export default function EmployeeForm({
  employee,
  onSaved,
  onCancel,
}: {
  employee: Employee | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(employee?.name ?? "");
  const [department, setDepartment] = useState<Department>(employee?.department ?? "SUPPORT");
  const [dateOfJoining, setDateOfJoining] = useState(employee?.dateOfJoining ?? "");
  const [salary, setSalary] = useState(employee?.salary ?? "");
  const [leaveBalance, setLeaveBalance] = useState(employee?.leaveBalance ?? "0.0");
  const [status, setStatus] = useState<EmploymentStatus>(employee?.status ?? "CONFIRMED");
  const [docsComplete, setDocsComplete] = useState(employee ? employee.docsComplete : true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!name.trim()) {
      setError("A record needs a name.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (employee) {
        await employeesApi.update(employee.id, {
          name: name.trim(),
          department,
          dateOfJoining: dateOfJoining || undefined,
          salary: salary || undefined,
          leaveBalance: leaveBalance || "0.0",
          status,
          docsComplete,
        });
      } else {
        // CreateEmployeeDto has no docsComplete field (only UpdateEmployeeDto
        // adds it) — the backend defaults a new record's docsComplete to
        // false, so if the form was set to "Complete" for a brand-new hire,
        // immediately follow up with an update to set it correctly.
        const created = await employeesApi.create({
          name: name.trim(),
          department,
          dateOfJoining: dateOfJoining || undefined,
          salary: salary || undefined,
          leaveBalance: leaveBalance || "0.0",
          status,
          benefits: ["PF"],
        });
        if (docsComplete) {
          await employeesApi.update(created.id, { docsComplete: true });
        }
      }
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save the record.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      id="emp-form"
      className="pad"
      style={{ padding: "18px 26px", background: "#f8fafd", borderBottom: "1px solid #eff2f6" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <b style={{ fontSize: 14 }}>{employee ? `Edit ${employee.name}` : "Add an employee"}</b>
        <span className="dim" style={{ fontSize: 12 }}>PF opens automatically on joining</span>
      </div>
      <div className="frm">
        <label className="fld w1">
          <span className="lbl">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoFocus />
        </label>
        <label className="fld">
          <span className="lbl">Department</span>
          <select value={department} onChange={(e) => setDepartment(e.target.value as Department)}>
            {DEPARTMENT_OPTIONS.map((d) => (
              <option key={d} value={d}>{DEPARTMENT_LABEL[d]}</option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span className="lbl">Date of appointment</span>
          <input value={dateOfJoining} onChange={(e) => setDateOfJoining(e.target.value)} placeholder="15 Sep 2026" />
        </label>
        <label className="fld">
          <span className="lbl">Annual salary</span>
          <input value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="$36,000" />
        </label>
        <label className="fld">
          <span className="lbl">Leave left</span>
          <input value={leaveBalance} onChange={(e) => setLeaveBalance(e.target.value)} placeholder="0.0" style={{ width: 90 }} />
        </label>
        <label className="fld">
          <span className="lbl">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as EmploymentStatus)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span className="lbl">Documents</span>
          <select value={docsComplete ? "complete" : "missing"} onChange={(e) => setDocsComplete(e.target.value === "complete")}>
            <option value="complete">Complete</option>
            <option value="missing">Missing</option>
          </select>
        </label>
        <span className="btn sm pri" style={{ opacity: saving ? 0.6 : 1 }} onClick={handleSave}>
          {saving ? "Saving…" : "Save"}
        </span>
        <span className="btn sm" onClick={onCancel}>Cancel</span>
        <span className="dim" style={{ fontSize: 12 }}>{error}</span>
      </div>
    </div>
  );
}


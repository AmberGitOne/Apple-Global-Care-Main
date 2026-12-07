"use client";

import { useState } from "react";
import { customerAccountsApi, ApiError, type CustomerAccount, type CustomerAccountStatus, type LicenceStatus } from "@/lib/api";
import { ACCOUNT_TYPES, STATUS_LABEL, LICENCE_LABEL } from "./account-constants";

/**
 * Add/edit form for a customer account, posting to the real backend
 * (POST/PATCH /customer-accounts) — the live equivalent of the legacy
 * accounts.html table's rows, which were static demo HTML with no way to
 * add, edit or adjust a credit limit.
 */
export default function AccountForm({
  account,
  onSaved,
  onCancel,
}: {
  account: CustomerAccount | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState(account?.type ?? ACCOUNT_TYPES[0]);
  const [country, setCountry] = useState(account?.country ?? "");
  const [creditLimit, setCreditLimit] = useState(String(account?.creditLimit ?? 0));
  const [exposure, setExposure] = useState(String(account?.exposure ?? 0));
  const [terms, setTerms] = useState(account?.terms ?? "");
  const [licenceStatus, setLicenceStatus] = useState<LicenceStatus>(account?.licenceStatus ?? "VERIFIED");
  const [status, setStatus] = useState<CustomerAccountStatus>(account?.status ?? "ACTIVE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!name.trim()) {
      setError("Give the account a name.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: name.trim(),
        type: type || undefined,
        country: country || undefined,
        creditLimit: parseFloat(creditLimit) || 0,
        exposure: parseFloat(exposure) || 0,
        terms: terms || undefined,
        licenceStatus,
        status,
      };
      if (account) {
        await customerAccountsApi.update(account.id, payload);
      } else {
        await customerAccountsApi.create(payload);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save the account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pad" style={{ padding: "14px 18px", background: "#f8fafd", borderBottom: "1px solid #eff2f6" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <b style={{ fontSize: 14 }}>{account ? `Edit ${account.name}` : "Add an account"}</b>
      </div>
      <div className="frm">
        <label className="fld w1">
          <span className="lbl">Account name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="St. James's Hospital" autoFocus />
        </label>
        <label className="fld">
          <span className="lbl">Type</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span className="lbl">Country</span>
          <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Ireland" />
        </label>
        <label className="fld">
          <span className="lbl">Credit limit</span>
          <input value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} placeholder="500000" />
        </label>
        <label className="fld">
          <span className="lbl">Exposure</span>
          <input value={exposure} onChange={(e) => setExposure(e.target.value)} placeholder="412000" />
        </label>
        <label className="fld">
          <span className="lbl">Terms</span>
          <input value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="60 days" />
        </label>
        <label className="fld">
          <span className="lbl">Licence</span>
          <select value={licenceStatus} onChange={(e) => setLicenceStatus(e.target.value as LicenceStatus)}>
            {(Object.keys(LICENCE_LABEL) as LicenceStatus[]).map((l) => (
              <option key={l} value={l}>{LICENCE_LABEL[l]}</option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span className="lbl">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as CustomerAccountStatus)}>
            {(Object.keys(STATUS_LABEL) as CustomerAccountStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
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

